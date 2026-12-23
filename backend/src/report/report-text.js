// AUTO-GENERATED from lib/report-text.ts by scripts/sync-backend-report.mjs.
// Do not edit by hand; run "node scripts/sync-backend-report.mjs" from the repo root.
function tr(language, en, hi) {
    return language === "hi" ? hi : en;
}
function answerStatusLine(item) {
    return `${item.answerLabel} — ${item.statusLabel}`;
}
function appendAdviceDetails(lines, item, language, labels, isFood) {
    lines.push(`${item.number}. ${item.title}`);
    lines.push(`   ${labels.question}: ${item.question}`);
    lines.push(`   ${labels.yourAnswer}: ${answerStatusLine(item)}`);
    lines.push(`   ${labels.habitAssessment}: ${item.assessment}`);
    if (isFood) {
        lines.push(`   ${labels.dietaryAdvice}: ${item.advice}`);
        if (item.alternatives.length > 0) {
            lines.push(`   ${labels.healthierAlternatives}:`);
            for (const alt of item.alternatives)
                lines.push(`     - ${alt}`);
        }
        lines.push(`   ${item.healthy ? labels.benefitMaintain : labels.benefitImprove}: ${item.benefit}`);
    }
    else {
        lines.push(`   ${labels.practicalAdvice}: ${item.advice}`);
        if (item.dailyActions.length > 0) {
            lines.push(`   ${labels.dailyActions}:`);
            for (const action of item.dailyActions)
                lines.push(`     - ${action}`);
        }
        lines.push(`   ${item.healthy ? labels.benefitMaintain : labels.benefitImprove}: ${item.benefit}`);
    }
}
/** Complete, portable plain-text version of the structured lifestyle report. */
export function buildLifestyleReportText(report) {
    const { labels, language, patient, overall, plan } = report;
    const lines = [];
    lines.push(report.title.toUpperCase());
    lines.push(report.subtitle);
    lines.push("=".repeat(64));
    lines.push("");
    lines.push(`A. ${labels.patientInformation}`);
    lines.push(`${labels.patientName}: ${patient.name}`);
    lines.push(`${labels.age}: ${patient.age ?? "-"}`);
    if (patient.gender)
        lines.push(`${labels.gender}: ${patient.gender}`);
    lines.push(`${labels.assessmentDate}: ${patient.assessmentDateLabel}`);
    lines.push(`${labels.assessmentId}: ${patient.assessmentId}`);
    lines.push(`${labels.patientId}: ${patient.patientCode}`);
    lines.push("");
    lines.push(`B. ${labels.overallHeading}`);
    lines.push(`${labels.totalScore}: ${overall.score} ${labels.scoreOutOf} (${overall.percentage}%)`);
    lines.push(`${labels.category}: ${overall.categoryLabel}`);
    lines.push(tr(language, `Scale: ${labels.scalePoor} | ${labels.scaleAverage} | ${labels.scaleGood}`, `पैमाना: ${labels.scalePoor} | ${labels.scaleAverage} | ${labels.scaleGood}`));
    lines.push(`${labels.healthyHabitsCount}: ${overall.healthyCount}`);
    lines.push(`${labels.improvementAreasCount}: ${overall.improvementCount}`);
    lines.push(overall.title);
    lines.push(overall.explanation);
    lines.push("");
    lines.push(`C. ${labels.foodHeading}`);
    lines.push(labels.foodIntro);
    lines.push("");
    for (const item of report.foodAdvice) {
        appendAdviceDetails(lines, item, language, labels, true);
        lines.push("");
    }
    lines.push(`D. ${labels.lifestyleHeading}`);
    lines.push(labels.lifestyleIntro);
    lines.push("");
    for (const item of report.lifestyleAdvice) {
        appendAdviceDetails(lines, item, language, labels, false);
        lines.push("");
    }
    lines.push(`E. ${labels.planHeading}`);
    lines.push(plan.intro);
    lines.push("");
    lines.push(`${labels.topPriorities}:`);
    if (plan.topPriorities.length > 0) {
        for (const priority of plan.topPriorities) {
            lines.push(`${priority.rank}. ${priority.title} (${priority.priorityLabel}) — ${priority.why}`);
            lines.push(`   ${tr(language, "Action", "क्रिया")}: ${priority.action}`);
        }
    }
    else {
        lines.push(`- ${plan.topPrioritiesEmpty}`);
    }
    lines.push("");
    lines.push(`${labels.dailyFoodPlan}:`);
    for (const step of plan.dailyFoodPlan)
        lines.push(`- ${step}`);
    lines.push("");
    const planSections = [plan.activity, plan.hydration, plan.sleep, plan.stress];
    for (const section of planSections) {
        lines.push(`${section.title}`);
        lines.push(section.advice);
        for (const action of section.actions)
            lines.push(`  - ${action}`);
        lines.push("");
    }
    lines.push(`${labels.routineTitle}:`);
    for (const step of plan.routine) {
        lines.push(`- ${step.time} — ${step.title}: ${step.detail}`);
    }
    lines.push("");
    lines.push(`F. ${labels.positiveHeading}`);
    lines.push(report.positiveHabitsIntro);
    for (const habit of report.positiveHabits) {
        lines.push(`${habit.number}. ${habit.title}`);
        lines.push(`   ${habit.currentHabit}`);
        lines.push(`   ${tr(language, "Encouragement", "प्रोत्साहन")}: ${habit.encouragement}`);
        lines.push(`   ${labels.whyItMatters}: ${habit.whyItMatters}`);
    }
    if (report.positiveHabits.length === 0)
        lines.push(`- ${labels.positiveEmpty}`);
    lines.push("");
    lines.push(`G. ${labels.thirtyDayHeading}`);
    lines.push(labels.thirtyDayIntro);
    lines.push("");
    for (const week of report.thirtyDayPlan) {
        lines.push(week.title);
        lines.push(`  ${tr(language, "Focus", "ध्यान")}: ${week.focus}`);
        for (const action of week.actions)
            lines.push(`  - ${action}`);
        lines.push("");
    }
    lines.push(`H. ${labels.summaryHeading}`);
    lines.push(`${labels.summaryCurrent}: ${report.finalSummary.currentAssessment}`);
    lines.push(`${labels.summaryDietary}: ${report.finalSummary.majorDietaryConcerns}`);
    lines.push(`${labels.summaryPositive}: ${report.finalSummary.positiveHabits}`);
    lines.push(`${labels.summaryPriority}:`);
    for (const item of report.finalSummary.priorityImprovements)
        lines.push(`  - ${item}`);
    lines.push(`${labels.summaryFollowUp}: ${report.finalSummary.followUp}`);
    lines.push("");
    lines.push(`${labels.disclaimerHeading}: ${report.disclaimer}`);
    lines.push("");
    lines.push(tr(language, "Generated by Sutra Health — Personalized Lifestyle Assessment", "Sutra Health द्वारा तैयार — व्यक्तिगत जीवनशैली मूल्यांकन"));
    return lines.join("\n");
}
