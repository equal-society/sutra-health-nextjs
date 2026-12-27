import type { LifestyleReport, ReportCircleColor } from "./lifestyle-report";

const CIRCLE_SYMBOL: Record<ReportCircleColor, string> = {
  red: "🔴",
  green: "🟢",
  yellow: "🟡",
};

function formatScoreOrder(report: LifestyleReport): string {
  const { language, labels, overall } = report;
  return language === "hi"
    ? `${labels.scoreOutOf} ${overall.score}`
    : `${overall.score} ${labels.scoreOutOf}`;
}

/** Complete, portable plain-text version of the structured lifestyle report. */
export function buildLifestyleReportText(report: LifestyleReport): string {
  const { labels, patient, health, overall, circleGroups, resources } = report;
  const lines: string[] = [];

  lines.push(`*${report.title}*`);
  lines.push("");

  lines.push(`*A. ${labels.patientInformation}*`);
  lines.push(`- ${labels.patientName}: ${patient.name}`);
  lines.push(`- ${labels.age}: ${patient.age ?? "-"}`);
  lines.push(`- ${labels.gender}: ${patient.gender || "-"}`);
  lines.push(`- ${labels.assessmentDate}: ${patient.assessmentDateLabel}`);
  lines.push(`- ${labels.patientId}: ${patient.patientCode}`);
  lines.push(
    `- ${labels.totalScore}: ${formatScoreOrder(report)} (${overall.percentage}%) — ${overall.categoryLabel} (${CIRCLE_SYMBOL[overall.status]})`,
  );
  lines.push("");

  lines.push(`*B. ${labels.healthHeading}*`);
  if (health.items.length === 0) {
    lines.push(labels.healthEmpty);
  } else {
    for (const item of health.items) {
      lines.push(
        `- ${item.label}: ${item.value}${item.category ? ` (${item.category})` : ""}`,
      );
    }
  }
  lines.push("");

  lines.push(`*C. ${labels.summaryHeading}*`);
  for (const group of circleGroups) {
    lines.push("");
    if (group.key === "avoid") {
      lines.push(`*${CIRCLE_SYMBOL[group.color]} ${labels.avoidItemsHeading}*`);
      lines.push(
        `- ${labels.groupScoreLabel}: ${group.score}/${group.maxScore} (${group.bandLabel})`,
      );
      lines.push(`- ${labels.adviceLabel}: ${group.adviceHeading}`);
      for (const item of group.items) {
        lines.push(`  - ${item.title}`);
      }
    } else {
      lines.push(
        `*${CIRCLE_SYMBOL[group.color]} ${labels.groupScoreLabel}: ${group.score}/${group.maxScore} (${group.bandLabel})*`,
      );
      lines.push(`${labels.adviceLabel}: ${group.adviceHeading}:`);
      for (const item of group.items) {
        lines.push(`- ${item.title}`);
      }
    }
  }
  lines.push("");

  const yogaItem = resources.items.find((item) => item.key === "yogaSequence");
  lines.push(`*${labels.followUpHeading}*`);
  lines.push(yogaItem ? yogaItem.value : "-");
  lines.push("");

  lines.push(`*${resources.heading}*`);
  for (const item of resources.items) {
    if (item.key === "yogaSequence") continue;
    lines.push(`- ${item.label}: ${item.value}`);
  }
  lines.push("");

  lines.push(`*${labels.disclaimerHeading}*`);
  lines.push(report.disclaimer);
  return lines.join("\n");
}
