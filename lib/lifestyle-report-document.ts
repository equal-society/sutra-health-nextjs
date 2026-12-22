import type {
  LifestyleReport,
  PositiveHabit,
  ReportAdviceItem,
  ReportPlanSection,
  WeekPlan,
} from "./lifestyle-report";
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

function badgeClass(item: ReportAdviceItem): string {
  if (item.healthy) return "sr-badge-green";
  return item.impact === "high" ? "sr-badge-red" : "sr-badge-yellow";
}

function renderAdviceCard(
  item: ReportAdviceItem,
  report: LifestyleReport,
  isFood: boolean,
): string {
  const { labels } = report;
  const cardState = item.healthy
    ? "sr-card-healthy"
    : item.impact === "high"
      ? "sr-card-improve-high"
      : "sr-card-improve-moderate";
  const benefitLabel = item.healthy ? labels.benefitMaintain : labels.benefitImprove;

  const adviceBlock = isFood
    ? `<div class="sr-advice-box">
         <div class="sr-label">${escapeHtml(labels.dietaryAdvice)}</div>
         <p>${escapeHtml(item.advice)}</p>
       </div>
       <table class="sr-subgrid"><tr>
         <td>
           <div class="sr-alt-title">${escapeHtml(labels.healthierAlternatives)}</div>
           ${ul(item.alternatives)}
         </td>
         <td>
           <div class="sr-alt-title">${escapeHtml(benefitLabel)}</div>
           <p style="margin-top:4px;font-size:12px;">${escapeHtml(item.benefit)}</p>
         </td>
       </tr></table>`
    : `<div class="sr-advice-box">
         <div class="sr-label">${escapeHtml(labels.practicalAdvice)}</div>
         <p>${escapeHtml(item.advice)}</p>
       </div>
       <table class="sr-subgrid"><tr>
         <td>
           <div class="sr-alt-title">${escapeHtml(labels.dailyActions)}</div>
           ${ul(item.dailyActions)}
         </td>
         <td>
           <div class="sr-alt-title">${escapeHtml(benefitLabel)}</div>
           <p style="margin-top:4px;font-size:12px;">${escapeHtml(item.benefit)}</p>
         </td>
       </tr></table>`;

  return `<div class="sr-block sr-card ${cardState}" data-pdf-block="true">
    <table class="sr-card-top"><tr>
      <td><div class="sr-card-title"><span class="sr-num">${String(item.number).padStart(2, "0")}</span>${escapeHtml(item.title)}</div></td>
      <td class="sr-badges">
        <span class="sr-badge sr-badge-answer">${escapeHtml(labels.yourAnswer)}: ${escapeHtml(item.answerLabel)}</span>
        <span class="sr-badge ${badgeClass(item)}">${escapeHtml(item.statusLabel)}</span>
      </td>
    </tr></table>
    <p class="sr-question"><strong>${escapeHtml(labels.question)}:</strong> ${escapeHtml(item.question)}</p>
    <p class="sr-assessment">${escapeHtml(item.assessment)}</p>
    ${adviceBlock}
  </div>`;
}

function renderPlanSection(section: ReportPlanSection, actionHeading: string): string {
  return `<div class="sr-block sr-section" data-pdf-block="true">
    <h2>${escapeHtml(section.title)}</h2>
    <p>${escapeHtml(section.advice)}</p>
    ${section.actions.length > 0 ? `<div class="sr-advice-box" style="margin-top:10px;"><div class="sr-label">${escapeHtml(actionHeading)}</div>${ul(section.actions)}</div>` : ""}
  </div>`;
}

function renderPositiveHabit(habit: PositiveHabit, report: LifestyleReport): string {
  const { labels } = report;
  return `<div class="sr-block sr-card sr-card-healthy" data-pdf-block="true">
    <div class="sr-card-title"><span class="sr-num">${String(habit.number).padStart(2, "0")}</span>${escapeHtml(habit.title)}</div>
    <p class="sr-question" style="margin-top:5px;">${escapeHtml(habit.question)}</p>
    <p class="sr-assessment">${escapeHtml(habit.currentHabit)}</p>
    <div class="sr-advice-box">
      <div class="sr-label">${escapeHtml(labels.whyItMatters)}</div>
      <p>${escapeHtml(habit.whyItMatters)}</p>
    </div>
    <div class="sr-benefit"><strong>${report.language === "hi" ? "प्रोत्साहन" : "Encouragement"}:</strong> ${escapeHtml(habit.encouragement)}</div>
  </div>`;
}

function renderWeek(week: WeekPlan, report: LifestyleReport): string {
  const focusLabel = report.language === "hi" ? "इस सप्ताह का ध्यान" : "Focus this week";
  return `<div class="sr-block" data-pdf-block="true">
    <div class="sr-week-head"><h3>${escapeHtml(week.title)}</h3></div>
    <div class="sr-week-body">
      <p class="sr-week-focus">${focusLabel}: ${escapeHtml(week.focus)}</p>
      ${ul(week.actions)}
    </div>
  </div>`;
}

/** HTML for the inner blocks of `.sr-doc`. Each top-level block is PDF-capturable. */
export function buildReportBodyHtml(report: LifestyleReport): string {
  const { labels, overall, patient, plan } = report;
  const statusClass =
    overall.status === "green"
      ? "sr-cat-green"
      : overall.status === "yellow"
        ? "sr-cat-yellow"
        : "sr-cat-red";
  const barClass =
    overall.status === "green"
      ? "sr-bar-green"
      : overall.status === "yellow"
        ? "sr-bar-yellow"
        : "sr-bar-red";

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

  const scale = [
    { label: labels.scalePoor, active: overall.category === "POOR", cls: "active-red" },
    { label: labels.scaleAverage, active: overall.category === "AVERAGE", cls: "active-yellow" },
    { label: labels.scaleGood, active: overall.category === "GOOD", cls: "active-green" },
  ];

  const prioritiesHtml =
    plan.topPriorities.length > 0
      ? plan.topPriorities
          .map(
            (p) => `<div class="sr-priority sr-priority-${p.priority}" data-pdf-block="true">
              <div class="sr-priority-head"><span class="sr-priority-rank">${p.rank}</span>${escapeHtml(p.title)}
                <span class="sr-badge ${p.priority === "high" ? "sr-badge-red" : "sr-badge-yellow"}">${escapeHtml(p.priorityLabel)}</span>
              </div>
              <p>${escapeHtml(p.why)}</p>
              <p class="sr-action">${escapeHtml(report.language === "hi" ? "करने योग्य कदम" : "Action")}: ${escapeHtml(p.action)}</p>
            </div>`,
          )
          .join("")
      : `<div class="sr-empty" data-pdf-block="true">${escapeHtml(plan.topPrioritiesEmpty)}</div>`;

  const routineRows = plan.routine
    .map(
      (step) => `<tr>
        <td>${escapeHtml(step.time)}</td>
        <td>${escapeHtml(step.title)}</td>
        <td>${escapeHtml(step.detail)}</td>
      </tr>`,
    )
    .join("");

  const habitBlocks = report.positiveHabits.map((habit) => renderPositiveHabit(habit, report)).join("");
  const priorityListHtml = report.finalSummary.priorityImprovements
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("");
  const actionHeading = report.language === "hi" ? "दैनिक कार्य" : "Daily actions";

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
</div>

<div class="sr-block sr-section" data-pdf-block="true">
  <div class="sr-kicker">B</div>
  <h2>${escapeHtml(labels.overallHeading)}</h2>
  <table class="sr-score-wrap"><tr>
    <td style="width:180px;">
      <div class="sr-score-number">${overall.score}<small> / ${overall.maxScore}</small></div>
      <div class="sr-score-percent">${escapeHtml(labels.totalScore)} &nbsp;•&nbsp; ${overall.percentage}%</div>
    </td>
    <td class="sr-score-side">
      <span class="sr-cat-badge ${statusClass}">${escapeHtml(labels.category)}: ${escapeHtml(overall.categoryLabel)}</span>
    </td>
  </tr></table>
  <div class="sr-bar-track"><div class="sr-bar-fill ${barClass}" style="width:${overall.percentage}%;"></div></div>
  <table class="sr-scale"><tr>
    ${scale
      .map(
        (s) =>
          `<td class="${s.active ? s.cls : ""}">${escapeHtml(s.label)}${s.active ? " ✓" : ""}</td>`,
      )
      .join("")}
  </tr></table>
  <table class="sr-counts"><tr>
    <td><div class="sr-label">${escapeHtml(labels.healthyHabitsCount)}</div><strong>${overall.healthyCount} / ${overall.maxScore}</strong></td>
    <td><div class="sr-label">${escapeHtml(labels.improvementAreasCount)}</div><strong>${overall.improvementCount} / ${overall.maxScore}</strong></td>
  </tr></table>
  <p class="sr-explanation">${escapeHtml(overall.explanation)}</p>
</div>

<div class="sr-block sr-section-head" data-pdf-block="true">
  <div class="sr-kicker">C &nbsp;•&nbsp; 14 ${escapeHtml(report.language === "hi" ? "पैरामीटर" : "parameters")}</div>
  <h2>${escapeHtml(labels.foodHeading)}</h2>
  <p>${escapeHtml(labels.foodIntro)}</p>
</div>
${report.foodAdvice.map((item) => renderAdviceCard(item, report, true)).join("")}

<div class="sr-block sr-section-head" data-pdf-block="true">
  <div class="sr-kicker">D &nbsp;•&nbsp; 7 ${escapeHtml(report.language === "hi" ? "पैरामीटर" : "parameters")}</div>
  <h2>${escapeHtml(labels.lifestyleHeading)}</h2>
  <p>${escapeHtml(labels.lifestyleIntro)}</p>
</div>
${report.lifestyleAdvice.map((item) => renderAdviceCard(item, report, false)).join("")}

<div class="sr-block sr-section-head" data-pdf-block="true">
  <div class="sr-kicker">E</div>
  <h2>${escapeHtml(labels.planHeading)}</h2>
  <p>${escapeHtml(plan.intro)}</p>
</div>

<div class="sr-block sr-section" data-pdf-block="true">
  <h2>${escapeHtml(labels.topPriorities)}</h2>
  ${prioritiesHtml}
</div>

<div class="sr-block sr-section" data-pdf-block="true">
  <h2>${escapeHtml(labels.dailyFoodPlan)}</h2>
  ${ul(plan.dailyFoodPlan)}
</div>

${renderPlanSection(plan.activity, actionHeading)}
${renderPlanSection(plan.hydration, actionHeading)}
${renderPlanSection(plan.sleep, actionHeading)}
${renderPlanSection(plan.stress, actionHeading)}

<div class="sr-block sr-section" data-pdf-block="true">
  <h2>${escapeHtml(labels.routineTitle)}</h2>
  <table class="sr-table sr-routine">
    <thead><tr><th>${escapeHtml(labels.routineTime)}</th><th>${escapeHtml(report.language === "hi" ? "चरण" : "Step")}</th><th>${escapeHtml(report.language === "hi" ? "विवरण" : "Details")}</th></tr></thead>
    <tbody>${routineRows}</tbody>
  </table>
</div>

<div class="sr-block sr-section-head" data-pdf-block="true">
  <div class="sr-kicker">F</div>
  <h2>${escapeHtml(labels.positiveHeading)}</h2>
  <p>${escapeHtml(report.positiveHabitsIntro)}</p>
</div>
${habitBlocks || `<div class="sr-block sr-empty" data-pdf-block="true">${escapeHtml(labels.positiveEmpty)}</div>`}

<div class="sr-block sr-section-head" data-pdf-block="true">
  <div class="sr-kicker">G</div>
  <h2>${escapeHtml(labels.thirtyDayHeading)}</h2>
  <p>${escapeHtml(labels.thirtyDayIntro)}</p>
</div>
${report.thirtyDayPlan.map((week) => renderWeek(week, report)).join("")}

<div class="sr-block sr-section" data-pdf-block="true">
  <div class="sr-kicker">H</div>
  <h2>${escapeHtml(labels.summaryHeading)}</h2>
  <table class="sr-table sr-summary-table">
    <tr><td>${escapeHtml(labels.summaryCurrent)}</td><td>${escapeHtml(report.finalSummary.currentAssessment)}</td></tr>
    <tr><td>${escapeHtml(labels.summaryDietary)}</td><td>${escapeHtml(report.finalSummary.majorDietaryConcerns)}</td></tr>
    <tr><td>${escapeHtml(labels.summaryPositive)}</td><td>${escapeHtml(report.finalSummary.positiveHabits)}</td></tr>
    <tr><td>${escapeHtml(labels.summaryPriority)}</td><td><ul>${priorityListHtml}</ul></td></tr>
    <tr><td>${escapeHtml(labels.summaryFollowUp)}</td><td>${escapeHtml(report.finalSummary.followUp)}</td></tr>
  </table>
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
