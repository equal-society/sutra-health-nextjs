import type { LifestyleReport, ReportRecommendationItem } from "./lifestyle-report";
import { REPORT_DOCUMENT_CSS } from "./lifestyle-report-document-css";

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function ul(items: string[], className = ""): string {
  if (items.length === 0) return "";
  const cls = className ? ` class="${className}"` : "";
  return `<ul${cls}>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

function renderRecommendationItem(item: ReportRecommendationItem, report: LifestyleReport): string {
  const { labels } = report;
  const cardState =
    item.impact === "high" ? "sr-card-improve-high" : "sr-card-improve-moderate";
  const badgeClass = item.impact === "high" ? "sr-badge-red" : "sr-badge-yellow";
  return `<div class="sr-block sr-card ${cardState}" data-pdf-block="true">
    <table class="sr-card-top"><tr>
      <td><div class="sr-card-title">${escapeHtml(item.title)}</div></td>
      <td class="sr-badges">
        <span class="sr-badge ${badgeClass}">${escapeHtml(item.priorityLabel)}</span>
      </td>
    </tr></table>
    <div class="sr-advice-box">
      <p>${escapeHtml(item.advice)}</p>
    </div>
    ${
      item.actions.length > 0
        ? `<div class="sr-alt-title">${escapeHtml(labels.actionsLabel)}</div>${ul(item.actions, "sr-action-list")}`
        : ""
    }
  </div>`;
}

/** HTML for the inner blocks of `.sr-doc`. Each top-level block is PDF-capturable. */
export function buildReportBodyHtml(report: LifestyleReport): string {
  const { labels, overall, patient, summary, recommendations, nextSteps } = report;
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

  const recommendationsHtml =
    recommendations.length === 0
      ? `<div class="sr-block sr-empty" data-pdf-block="true">${escapeHtml(labels.recommendationsEmpty)}</div>`
      : recommendations
          .map(
            (category) => `<div class="sr-category">
    <div class="sr-block sr-category-head" data-pdf-block="true">
      <h3>${escapeHtml(category.title)}</h3>
    </div>
    ${category.items.map((item) => renderRecommendationItem(item, report)).join("")}
  </div>`,
          )
          .join("");

  const positiveHtml =
    report.positiveHabits.length > 0
      ? `<div class="sr-block sr-positive-block" data-pdf-block="true">
    <ul class="sr-habit-list">
      ${report.positiveHabits
        .map((habit) => `<li>${escapeHtml(habit.label)}</li>`)
        .join("")}
    </ul>
  </div>`
      : "";

  const nextStepsHtml =
    nextSteps.steps.length > 0
      ? `<div class="sr-block sr-section" data-pdf-block="true">
    <ol class="sr-next-steps">
      ${nextSteps.steps
        .map(
          (step) =>
            `<li><strong>${escapeHtml(step.title)}</strong><p>${escapeHtml(step.detail)}</p></li>`,
        )
        .join("")}
    </ol>
  </div>`
      : `<div class="sr-block sr-empty" data-pdf-block="true">${escapeHtml(nextSteps.allHealthyMessage)}</div>`;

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
  ${
    summary.focusAreas.length > 0
      ? `<div class="sr-alt-title">${escapeHtml(labels.focusAreasLabel)}</div>${ul(summary.focusAreas, "sr-focus-list")}`
      : ""
  }
</div>

<div class="sr-block sr-section-head" data-pdf-block="true">
  <div class="sr-kicker">C</div>
  <h2>${escapeHtml(labels.recommendationsHeading)}</h2>
  ${recommendations.length > 0 ? `<p>${escapeHtml(report.recommendationsIntro)}</p>` : ""}
</div>
${recommendationsHtml}

<div class="sr-block sr-section-head" data-pdf-block="true">
  <div class="sr-kicker">D</div>
  <h2>${escapeHtml(labels.positiveHeading)}</h2>
  <p>${escapeHtml(report.positiveHabitsIntro)}</p>
</div>
${positiveHtml}

<div class="sr-block sr-section-head" data-pdf-block="true">
  <div class="sr-kicker">E</div>
  <h2>${escapeHtml(labels.nextStepsHeading)}</h2>
  <p>${escapeHtml(nextSteps.intro)}</p>
</div>
${nextStepsHtml}

<div class="sr-block sr-section" data-pdf-block="true">
  <div class="sr-label">${escapeHtml(labels.nextStepsFollowUp)}</div>
  <p class="sr-followup">${escapeHtml(nextSteps.followUp)}</p>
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
