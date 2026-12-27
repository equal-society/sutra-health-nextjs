import type { LifestyleReport } from "./lifestyle-report";
import { REPORT_DOCUMENT_CSS } from "./lifestyle-report-document-css";

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderResourceValue(item: LifestyleReport["resources"]["items"][number]): string {
  if (!item.href) return `<span class="sr-value">${escapeHtml(item.value)}</span>`;
  return `<a class="sr-resource-link" href="${escapeHtml(item.href)}"${
    item.href.startsWith("http") ? ` target="_blank" rel="noopener noreferrer"` : ""
  }>${escapeHtml(item.value)}</a>`;
}

function renderItemsList(items: LifestyleReport["circleGroups"][number]["items"]): string {
  if (items.length === 0) return "";
  return `<ul class="sr-circle-items">${items
    .map((item) => `<li>${escapeHtml(item.title)}</li>`)
    .join("")}</ul>`;
}

/** HTML for the inner blocks of `.sr-doc`. Each top-level block is PDF-capturable. */
export function buildReportBodyHtml(report: LifestyleReport): string {
  const { labels, overall, patient, health, circleGroups, resources, language } = report;

  const scoreText =
    language === "hi"
      ? `${labels.scoreOutOf} ${overall.score}`
      : `${overall.score} ${labels.scoreOutOf}`;

  const patientItems = [
    `<li><strong>${escapeHtml(labels.patientName)}:</strong> ${escapeHtml(patient.name)}</li>`,
    `<li><strong>${escapeHtml(labels.age)}:</strong> ${escapeHtml(patient.age ?? "-")}</li>`,
    `<li><strong>${escapeHtml(labels.gender)}:</strong> ${escapeHtml(patient.gender || "-")}</li>`,
    `<li><strong>${escapeHtml(labels.assessmentDate)}:</strong> ${escapeHtml(patient.assessmentDateLabel)}</li>`,
    `<li><strong>${escapeHtml(labels.patientId)}:</strong> ${escapeHtml(patient.patientCode)}</li>`,
    `<li><strong>${escapeHtml(labels.totalScore)}:</strong> ${escapeHtml(scoreText)} (${overall.percentage}%) — ${escapeHtml(overall.categoryLabel)} (<span class="sr-inline-dot sr-inline-dot-${overall.status}" aria-hidden="true"></span>)</li>`,
  ].join("");

  const healthHtml =
    health.items.length === 0
      ? `<div class="sr-empty">${escapeHtml(labels.healthEmpty)}</div>`
      : `<ul class="sr-info-list">${health.items
          .map(
            (item) =>
              `<li><strong>${escapeHtml(item.label)}:</strong> ${escapeHtml(item.value)}${
                item.category ? ` (${escapeHtml(item.category)})` : ""
              }</li>`,
          )
          .join("")}</ul>`;

  const circleGroupsHtml = circleGroups
    .map((group) => {
      const tone = group.color;
      if (group.key === "avoid") {
        return `<div class="sr-block sr-circle-group sr-group-${tone}" data-pdf-block="true">
  <h3 class="sr-group-title"><span class="sr-dot sr-dot-${tone}" aria-hidden="true"></span>${escapeHtml(labels.avoidItemsHeading)}</h3>
  <ul class="sr-info-list">
    <li>${escapeHtml(labels.groupScoreLabel)}: ${group.score}/${group.maxScore} (${escapeHtml(group.bandLabel)})</li>
    <li>${escapeHtml(labels.adviceLabel)}: ${escapeHtml(group.adviceHeading)}${renderItemsList(group.items)}</li>
  </ul>
</div>`;
      }
      return `<div class="sr-block sr-circle-group sr-group-${tone}" data-pdf-block="true">
  <h3 class="sr-group-title"><span class="sr-dot sr-dot-${tone}" aria-hidden="true"></span>${escapeHtml(labels.groupScoreLabel)}: ${group.score}/${group.maxScore} (${escapeHtml(group.bandLabel)})</h3>
  <p class="sr-circle-advice">${escapeHtml(labels.adviceLabel)}: ${escapeHtml(group.adviceHeading)}:</p>
  ${renderItemsList(group.items)}
</div>`;
    })
    .join("\n");

  const yogaItem = resources.items.find((item) => item.key === "yogaSequence");
  const contactItems = resources.items.filter((item) => item.key !== "yogaSequence");
  const contactHtml = contactItems
    .map(
      (item) =>
        `<li><strong>${escapeHtml(item.label)}:</strong> ${renderResourceValue(item)}</li>`,
    )
    .join("");

  return `
<div class="sr-block sr-header" data-pdf-block="true">
  <h1>${escapeHtml(report.title)}</h1>
</div>

<div class="sr-block sr-section" data-pdf-block="true">
  <h2>A. ${escapeHtml(labels.patientInformation)}</h2>
  <ul class="sr-info-list">${patientItems}</ul>
</div>

<div class="sr-block sr-section" data-pdf-block="true">
  <h2>B. ${escapeHtml(labels.healthHeading)}</h2>
  ${healthHtml}
</div>

<div class="sr-block sr-section" data-pdf-block="true">
  <h2>C. ${escapeHtml(labels.summaryHeading)}</h2>
</div>
${circleGroupsHtml}

<div class="sr-block sr-section" data-pdf-block="true">
  <h2>${escapeHtml(labels.followUpHeading)}</h2>
  ${
    yogaItem
      ? `<p class="sr-followup">${renderResourceValue(yogaItem)}</p>`
      : `<div class="sr-empty">-</div>`
  }
</div>

<div class="sr-block sr-section" data-pdf-block="true">
  <h2>${escapeHtml(resources.heading)}</h2>
  <ul class="sr-info-list">${contactHtml}</ul>
</div>

<div class="sr-block sr-disclaimer" data-pdf-block="true">
  <h3>${escapeHtml(labels.disclaimerHeading)}</h3>
  <p>${escapeHtml(report.disclaimer)}</p>
</div>`.trim();
}

/** Complete standalone HTML document used for printing. */
export function buildReportDocumentHtml(report: LifestyleReport): string {
  const body = buildReportBodyHtml(report);
  return `<!doctype html>
<html lang="${escapeHtml(report.language)}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(report.title)} — ${escapeHtml(report.patient.name)}</title>
  <style>${REPORT_DOCUMENT_CSS}</style>
</head>
<body style="margin:0;background:#ffffff;">
  <div class="sr-doc" id="lifestyle-report-document">${body}</div>
</body>
</html>`;
}
