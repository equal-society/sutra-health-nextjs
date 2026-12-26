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

function renderAdviceItem(item: LifestyleReport["advice"][number]): string {
  return `<div class="sr-block sr-card sr-card-improve-moderate" data-pdf-block="true">
    <div class="sr-card-title">${escapeHtml(item.title)}</div>
    <div class="sr-advice-box">
      <p>${escapeHtml(item.advice)}</p>
    </div>
  </div>`;
}

/** HTML for the inner blocks of `.sr-doc`. Each top-level block is PDF-capturable. */
export function buildReportBodyHtml(report: LifestyleReport): string {
  const { labels, overall, patient, health, summary, advice, resources } = report;
  const statusClass =
    overall.status === "green"
      ? "sr-cat-green"
      : overall.status === "yellow"
        ? "sr-cat-yellow"
        : "sr-cat-red";

  const patientInfoItems: Array<[string, string]> = [
    [labels.patientName, patient.name],
    [labels.age, patient.age != null ? String(patient.age) : "-"],
    [labels.gender, patient.gender || "-"],
    [labels.assessmentDate, patient.assessmentDateLabel],
    [labels.assessmentId, patient.assessmentId],
    [labels.patientId, patient.patientCode],
  ];
  const patientRows: string[] = [];
  for (let i = 0; i < patientInfoItems.length; i += 2) {
    const left = patientInfoItems[i];
    const right = patientInfoItems[i + 1];
    patientRows.push(
      `<tr><td><div class="sr-label">${escapeHtml(left[0])}</div><div class="sr-value">${escapeHtml(left[1])}</div></td>` +
        (right
          ? `<td><div class="sr-label">${escapeHtml(right[0])}</div><div class="sr-value">${escapeHtml(right[1])}</div></td>`
          : "<td></td>") +
        "</tr>",
    );
  }

  const healthRows = health.items
    .map((item) => {
      const toneClass =
        item.tone === "red"
          ? "sr-badge-red"
          : item.tone === "yellow"
            ? "sr-badge-yellow"
            : "sr-badge-green";
      return `<tr>
        <td style="width:34%;"><div class="sr-label">${escapeHtml(item.label)}</div></td>
        <td>
          <div class="sr-value">${escapeHtml(item.value)}</div>
          ${
            item.category
              ? `<span class="sr-badge ${toneClass}">${escapeHtml(item.category)}</span>`
              : ""
          }
        </td>
      </tr>`;
    })
    .join("");

  const healthHtml =
    health.items.length === 0
      ? `<div class="sr-empty">${escapeHtml(labels.healthEmpty)}</div>`
      : `<table class="sr-table">${healthRows}</table>`;

  const resourceRows = resources.items
    .map((item) => {
      const valueHtml = item.href
        ? `<a class="sr-resource-link" href="${escapeHtml(item.href)}"${
            item.href.startsWith("http")
              ? ` target="_blank" rel="noopener noreferrer"`
              : ""
          }>${escapeHtml(item.value)}</a>`
        : `<span class="sr-value">${escapeHtml(item.value)}</span>`;
      return `<tr>
        <td style="width:34%;"><div class="sr-label">${escapeHtml(item.label)}</div></td>
        <td>${valueHtml}</td>
      </tr>`;
    })
    .join("");

  const resourcesHtml = `<table class="sr-table sr-resources">${resourceRows}</table>`;

  const adviceHtml =
    advice.length === 0
      ? `<div class="sr-block sr-empty" data-pdf-block="true">${escapeHtml(labels.adviceEmpty)}</div>`
      : advice.map(renderAdviceItem).join("");

  return `
<div class="sr-block sr-header" data-pdf-block="true">
  <div class="sr-header-top">SUTRA HEALTH &nbsp;•&nbsp; ${escapeHtml(labels.reportSubtitle)}</div>
  <h1>${escapeHtml(report.title)}</h1>
  <div class="sr-header-sub">${escapeHtml(report.subtitle)}</div>
  <div class="sr-header-meta">
    <span>${escapeHtml(labels.assessmentId)}: <strong>${escapeHtml(patient.assessmentId)}</strong></span>
    <span>${escapeHtml(labels.patientId)}: <strong>${escapeHtml(patient.patientCode)}</strong></span>
    <span>${escapeHtml(labels.assessmentDate)}: <strong>${escapeHtml(patient.assessmentDateLabel)}</strong></span>
  </div>
</div>

<div class="sr-block sr-section" data-pdf-block="true">
  <div class="sr-kicker">A</div>
  <h2>${escapeHtml(labels.patientInformation)}</h2>
  <table class="sr-table sr-info-grid">${patientRows.join("")}</table>
  <div class="sr-score-inline">
    <span class="sr-score-inline-value">${overall.score}<small> / ${overall.maxScore}</small></span>
    <span class="sr-score-inline-meta">${escapeHtml(labels.totalScore)} &nbsp;•&nbsp; ${overall.percentage}%</span>
    <span class="sr-cat-badge ${statusClass}">${escapeHtml(labels.category)}: ${escapeHtml(overall.categoryLabel)}</span>
  </div>
</div>

<div class="sr-block sr-section" data-pdf-block="true">
  <div class="sr-kicker">B</div>
  <h2>${escapeHtml(labels.healthHeading)}</h2>
  ${healthHtml}
</div>

<div class="sr-block sr-section" data-pdf-block="true">
  <div class="sr-kicker">C</div>
  <h2>${escapeHtml(labels.summaryHeading)}</h2>
  <p class="sr-summary-status"><strong>${escapeHtml(labels.statusLabel)}:</strong> ${escapeHtml(overall.categoryLabel)}</p>
  <p class="sr-assessment">${escapeHtml(overall.title)}</p>
  <p class="sr-explanation">${escapeHtml(summary.statusText)}</p>
  <table class="sr-counts"><tr>
    <td><div class="sr-label">${escapeHtml(labels.healthyHabitsCount)}</div><strong>${overall.healthyCount} / ${overall.maxScore}</strong></td>
    <td><div class="sr-label">${escapeHtml(labels.improvementAreasCount)}</div><strong>${overall.improvementCount} / ${overall.maxScore}</strong></td>
  </tr></table>
  <div class="sr-advice-box sr-summary-box">
    <p>${escapeHtml(summary.improvementSummary)}</p>
  </div>
</div>

<div class="sr-block sr-section-head" data-pdf-block="true">
  <div class="sr-kicker">D</div>
  <h2>${escapeHtml(labels.adviceHeading)}</h2>
  ${advice.length > 0 ? `<p>${escapeHtml(report.adviceIntro)}</p>` : ""}
</div>
${adviceHtml}

<div class="sr-block sr-section-head" data-pdf-block="true">
  <div class="sr-kicker">E</div>
  <h2>${escapeHtml(labels.positiveHeading)}</h2>
  <p>${escapeHtml(report.positiveMessage)}</p>
</div>

<div class="sr-block sr-section-head" data-pdf-block="true">
  <div class="sr-kicker">F</div>
  <h2>${escapeHtml(labels.nextStepsHeading)}</h2>
  <p>${escapeHtml(report.nextStepsMessage)}</p>
</div>

<div class="sr-block sr-section" data-pdf-block="true">
  <div class="sr-kicker">G</div>
  <h2>${escapeHtml(labels.resourcesHeading)}</h2>
  ${resourcesHtml}
</div>

<div class="sr-block sr-disclaimer" data-pdf-block="true">
  <h3>${escapeHtml(labels.disclaimerHeading)}</h3>
  <p>${escapeHtml(report.disclaimer)}</p>
</div>

<div class="sr-block sr-footer" data-pdf-block="true">
  ${escapeHtml(labels.reportPreparedBy)} &nbsp;•&nbsp; ${escapeHtml(patient.assessmentId)}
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
