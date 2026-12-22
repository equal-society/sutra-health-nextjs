"use client";

import type {
  LifestyleReport,
  ReportAdviceItem,
  ReportPlanSection,
  WeekPlan,
} from "@/lib/lifestyle-report";

function statusBadgeClass(item: ReportAdviceItem): string {
  if (item.healthy) return "border-emerald-200 bg-emerald-50 text-emerald-800";
  return item.impact === "high"
    ? "border-red-200 bg-red-50 text-red-800"
    : "border-amber-200 bg-amber-50 text-amber-800";
}

function cardBorderClass(item: ReportAdviceItem): string {
  if (item.healthy) return "border-l-emerald-600";
  return item.impact === "high" ? "border-l-red-700" : "border-l-amber-500";
}

function SectionHeading({
  letter,
  title,
  intro,
  count,
  language,
}: {
  letter: string;
  title: string;
  intro?: string;
  count?: string;
  language: "en" | "hi";
}) {
  return (
    <div className="mb-5 border-l-4 border-[#17413D] bg-[#F1F5F1] px-4 py-4 sm:px-5">
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#65736D]">
        <span>{language === "hi" ? `खंड ${letter}` : `Section ${letter}`}</span>
        {count && <span aria-hidden="true">•</span>}
        {count && <span>{count}</span>}
      </div>
      <h2 className="mt-1 font-[var(--font-serif)] text-2xl font-semibold leading-tight text-[#17413D] sm:text-[28px]">
        {title}
      </h2>
      {intro && <p className="mt-2 max-w-4xl text-sm leading-6 text-[#65736D]">{intro}</p>}
    </div>
  );
}

function AdviceCard({ item, report, isFood }: { item: ReportAdviceItem; report: LifestyleReport; isFood: boolean }) {
  const { labels } = report;
  const benefitLabel = item.healthy ? labels.benefitMaintain : labels.benefitImprove;
  return (
    <article
      className={`rounded-r-xl border border-l-4 border-[#DDE3DC] bg-white p-4 shadow-[0_1px_2px_rgba(32,37,34,0.04)] sm:p-5 ${cardBorderClass(item)}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <h3 className="flex min-w-0 items-start gap-2 font-[var(--font-serif)] text-xl font-semibold leading-snug text-[#17413D]">
          <span className="mt-1 shrink-0 font-sans text-xs font-bold tracking-wider text-[#65736D]">
            {String(item.number).padStart(2, "0")}
          </span>
          <span>{item.title}</span>
        </h3>
        <div className="flex shrink-0 flex-wrap gap-1.5">
          <span className="inline-flex items-center rounded-full border border-[#DDE3DC] bg-[#F5F8F4] px-2.5 py-1 text-[11px] font-semibold text-[#17413D]">
            {labels.yourAnswer}: {item.answerLabel}
          </span>
          <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusBadgeClass(item)}`}>
            {item.statusLabel}
          </span>
        </div>
      </div>

      <p className="mt-3 text-xs leading-5 text-[#65736D] sm:text-[13px]">
        <span className="font-semibold text-[#3E4A45]">{labels.question}:</span> {item.question}
      </p>
      <p className="mt-2 text-sm font-medium leading-6 text-[#202522]">{item.assessment}</p>

      <div className="mt-3 rounded-lg bg-[#F7F9F7] p-3 sm:p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#65736D]">
          {isFood ? labels.dietaryAdvice : labels.practicalAdvice}
        </p>
        <p className="mt-1.5 text-sm leading-6 text-[#202522]">{item.advice}</p>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-[#E8ECE7] bg-[#FAFBF9] p-3 sm:p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#65736D]">
            {isFood ? labels.healthierAlternatives : labels.dailyActions}
          </p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-6 text-[#202522]">
            {(isFood ? item.alternatives : item.dailyActions).map((entry, index) => (
              <li key={`${item.index}-${index}`}>{entry}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border border-[#E8ECE7] bg-[#FAFBF9] p-3 sm:p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#65736D]">
            {isFood ? benefitLabel : (item.healthy ? labels.whyItMatters : benefitLabel)}
          </p>
          <p className="mt-2 text-sm leading-6 text-[#202522]">{item.benefit}</p>
          {!isFood && (
            <div className="mt-3 rounded-md bg-[#F1F5F1] px-3 py-2 text-xs leading-5 text-[#17413D]">
              <span className="font-semibold">{item.quickAction}</span>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function PlanSectionCard({ section, actionHeading }: { section: ReportPlanSection; actionHeading: string }) {
  return (
    <div className="rounded-xl border border-[#DDE3DC] bg-white p-4 sm:p-5">
      <h3 className="font-[var(--font-serif)] text-xl font-semibold text-[#17413D]">{section.title}</h3>
      <p className="mt-2 text-sm leading-6 text-[#202522]">{section.advice}</p>
      {section.actions.length > 0 && (
        <div className="mt-3 rounded-lg bg-[#F7F9F7] p-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#65736D]">{actionHeading}</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-6 text-[#202522]">
            {section.actions.map((action, index) => (
              <li key={index}>{action}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function WeekCard({ week, focusLabel }: { week: WeekPlan; focusLabel: string }) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#DDE3DC] bg-white">
      <div className="bg-[#17413D] px-4 py-3 sm:px-5">
        <h3 className="font-[var(--font-serif)] text-lg font-semibold text-white">{week.title}</h3>
      </div>
      <div className="p-4 sm:p-5">
        <p className="text-sm italic leading-6 text-[#65736D]">
          <span className="font-semibold not-italic text-[#3E4A45]">{focusLabel}:</span> {week.focus}
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-[#202522]">
          {week.actions.map((action, index) => (
            <li key={index}>{action}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function LifestyleReportView({ report }: { report: LifestyleReport }) {
  const { labels, overall, patient, plan, language } = report;
  const statusClasses =
    overall.status === "green"
      ? {
          badge: "border-emerald-200 bg-emerald-50 text-emerald-800",
          bar: "bg-emerald-700",
          text: "text-emerald-800",
        }
      : overall.status === "yellow"
        ? {
            badge: "border-amber-200 bg-amber-50 text-amber-800",
            bar: "bg-amber-500",
            text: "text-amber-800",
          }
        : {
            badge: "border-red-200 bg-red-50 text-red-800",
            bar: "bg-red-700",
            text: "text-red-800",
          };

  const scale = [
    { label: labels.scalePoor, active: overall.category === "POOR", activeClass: "border-red-300 bg-red-50 text-red-800" },
    { label: labels.scaleAverage, active: overall.category === "AVERAGE", activeClass: "border-amber-300 bg-amber-50 text-amber-800" },
    { label: labels.scaleGood, active: overall.category === "GOOD", activeClass: "border-emerald-300 bg-emerald-50 text-emerald-800" },
  ];

  const patientDetails = [
    { label: labels.patientName, value: patient.name },
    { label: labels.age, value: patient.age != null ? String(patient.age) : "-" },
    { label: labels.gender, value: patient.gender || "-" },
    { label: labels.assessmentDate, value: patient.assessmentDateLabel },
    { label: labels.assessmentId, value: patient.assessmentId },
    { label: labels.patientId, value: patient.patientCode },
  ];

  const focusLabel = language === "hi" ? "इस सप्ताह का ध्यान" : "Focus this week";
  const actionHeading = language === "hi" ? "दैनिक कार्य" : "Daily actions";

  return (
    <article
      className="overflow-hidden rounded-2xl border border-[#DDE3DC] bg-white text-[#202522] shadow-[0_8px_30px_rgba(23,65,61,0.06)]"
      aria-label={report.title}
      lang={language}
    >
      <header className="bg-[#17413D] px-5 py-6 text-white sm:px-8 sm:py-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C8BDA7]">
          Sutra Health • {report.subtitle}
        </p>
        <h1 className="mt-2 font-[var(--font-serif)] text-3xl font-semibold leading-tight sm:text-4xl">
          {report.title}
        </h1>
        <p className="mt-2 text-sm text-[#DCE8E4] sm:text-base">{report.subtitle}</p>
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/20 pt-4 text-xs text-[#E7EDE8] sm:text-[13px]">
          <span>
            {labels.assessmentId}: <strong className="font-semibold text-white">{patient.assessmentId}</strong>
          </span>
          <span>
            {labels.patientId}: <strong className="font-semibold text-white">{patient.patientCode}</strong>
          </span>
          <span>
            {labels.assessmentDate}: <strong className="font-semibold text-white">{patient.assessmentDateLabel}</strong>
          </span>
        </div>
      </header>

      <div className="space-y-10 px-4 py-6 sm:px-8 sm:py-8">
        {/* A. Patient Information */}
        <section>
          <SectionHeading letter="A" title={labels.patientInformation} language={language} />
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {patientDetails.map((item) => (
              <div key={item.label} className="rounded-xl border border-[#E8ECE7] bg-[#FAFBF9] px-4 py-3">
                <dt className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#65736D]">{item.label}</dt>
                <dd className="mt-1 break-words text-sm font-semibold text-[#202522]">{item.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* B. Overall Health Assessment */}
        <section>
          <SectionHeading letter="B" title={labels.overallHeading} language={language} />
          <div className="rounded-xl border border-[#DDE3DC] bg-white p-4 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-end gap-3">
                <p className="font-[var(--font-serif)] text-6xl font-semibold leading-none text-[#17413D]">
                  {overall.score}
                  <span className="font-sans text-base font-medium text-[#65736D]"> / {overall.maxScore}</span>
                </p>
                <div className="pb-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#65736D]">{labels.totalScore}</p>
                  <p className="text-sm text-[#65736D]">{overall.percentage}%</p>
                </div>
              </div>
              <div>
                <span className={`inline-flex items-center rounded-full border px-4 py-1.5 text-xs font-bold uppercase tracking-[0.1em] ${statusClasses.badge}`}>
                  {labels.category}: {overall.categoryLabel}
                </span>
              </div>
            </div>

            <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-[#EDF0EC]" aria-hidden="true">
              <div className={`h-3 rounded-full ${statusClasses.bar}`} style={{ width: `${overall.percentage}%` }} />
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {scale.map((item) => (
                <div
                  key={item.label}
                  className={`rounded-lg border px-3 py-2 text-center text-xs font-bold ${
                    item.active ? item.activeClass : "border-[#E1E6E0] bg-[#FAFBF9] text-[#65736D]"
                  }`}
                >
                  {item.label} {item.active && <span aria-hidden="true">✓</span>}
                </div>
              ))}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-[#E7E2D7] bg-[#F7F5EF] px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#65736D]">{labels.healthyHabitsCount}</p>
                <p className="mt-1 text-2xl font-bold text-[#17413D]">
                  {overall.healthyCount} <span className="text-sm font-medium text-[#65736D]">/ {overall.maxScore}</span>
                </p>
              </div>
              <div className="rounded-lg border border-[#E7E2D7] bg-[#F7F5EF] px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#65736D]">{labels.improvementAreasCount}</p>
                <p className="mt-1 text-2xl font-bold text-[#17413D]">
                  {overall.improvementCount} <span className="text-sm font-medium text-[#65736D]">/ {overall.maxScore}</span>
                </p>
              </div>
            </div>

            <p className="mt-4 rounded-lg border-l-4 border-[#91A298] bg-[#F7F9F7] px-4 py-3 text-sm leading-6 text-[#202522]">
              {overall.explanation}
            </p>
          </div>
        </section>

        {/* C. Food & Nutrition Advice */}
        <section>
          <SectionHeading
            letter="C"
            title={labels.foodHeading}
            intro={labels.foodIntro}
            count={language === "hi" ? "14 पैरामीटर" : "14 parameters"}
            language={language}
          />
          <div className="space-y-4">
            {report.foodAdvice.map((item) => (
              <AdviceCard key={item.index} item={item} report={report} isFood />
            ))}
          </div>
        </section>

        {/* D. Lifestyle & Wellness Advice */}
        <section>
          <SectionHeading
            letter="D"
            title={labels.lifestyleHeading}
            intro={labels.lifestyleIntro}
            count={language === "hi" ? "7 पैरामीटर" : "7 parameters"}
            language={language}
          />
          <div className="space-y-4">
            {report.lifestyleAdvice.map((item) => (
              <AdviceCard key={item.index} item={item} report={report} isFood={false} />
            ))}
          </div>
        </section>

        {/* E. Personalized Improvement Plan */}
        <section>
          <SectionHeading letter="E" title={labels.planHeading} intro={plan.intro} language={language} />
          <div className="space-y-5">
            <div className="rounded-xl border border-[#DDE3DC] bg-white p-4 sm:p-5">
              <h3 className="font-[var(--font-serif)] text-xl font-semibold text-[#17413D]">{labels.topPriorities}</h3>
              {plan.topPriorities.length === 0 ? (
                <p className="mt-3 rounded-lg border border-dashed border-[#C8D0C8] bg-[#FAFBF9] p-4 text-sm leading-6 text-[#65736D]">
                  {plan.topPrioritiesEmpty}
                </p>
              ) : (
                <ol className="mt-4 space-y-3">
                  {plan.topPriorities.map((p) => (
                    <li
                      key={p.rank}
                      className={`rounded-r-lg border border-l-4 border-[#DDE3DC] bg-white p-4 ${
                        p.priority === "high" ? "border-l-red-700" : "border-l-amber-500"
                      }`}
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <p className="flex items-center gap-3 text-sm font-bold text-[#17413D]">
                          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#17413D] text-xs text-white">
                            {p.rank}
                          </span>
                          {p.title}
                        </p>
                        <span
                          className={`inline-flex w-fit items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            p.priority === "high"
                              ? "border-red-200 bg-red-50 text-red-800"
                              : "border-amber-200 bg-amber-50 text-amber-800"
                          }`}
                        >
                          {p.priorityLabel}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-[#202522]">{p.why}</p>
                      <p className="mt-1.5 text-sm leading-6 text-[#17413D]">
                        <span className="font-semibold">{language === "hi" ? "करने योग्य कदम" : "Action"}:</span> {p.action}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="rounded-xl border border-[#DDE3DC] bg-white p-4 sm:p-5">
              <h3 className="font-[var(--font-serif)] text-xl font-semibold text-[#17413D]">{labels.dailyFoodPlan}</h3>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-[#202522]">
                {plan.dailyFoodPlan.map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
              </ul>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <PlanSectionCard section={plan.activity} actionHeading={actionHeading} />
              <PlanSectionCard section={plan.hydration} actionHeading={actionHeading} />
              <PlanSectionCard section={plan.sleep} actionHeading={actionHeading} />
              <PlanSectionCard section={plan.stress} actionHeading={actionHeading} />
            </div>

            <div className="rounded-xl border border-[#DDE3DC] bg-white p-4 sm:p-5">
              <h3 className="font-[var(--font-serif)] text-xl font-semibold text-[#17413D]">{labels.routineTitle}</h3>
              <ol className="mt-4 space-y-3">
                {plan.routine.map((step, index) => (
                  <li key={index} className="grid gap-2 rounded-lg border border-[#E8ECE7] bg-[#FAFBF9] p-3 sm:grid-cols-[130px_160px_minmax(0,1fr)] sm:gap-4">
                    <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#17413D]">{step.time}</span>
                    <span className="text-sm font-semibold text-[#202522]">{step.title}</span>
                    <span className="text-sm leading-6 text-[#202522]">{step.detail}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* F. Positive Health Habits */}
        <section>
          <SectionHeading letter="F" title={labels.positiveHeading} intro={report.positiveHabitsIntro} language={language} />
          {report.positiveHabits.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#C8D0C8] bg-[#FAFBF9] p-5 text-sm leading-6 text-[#65736D]">
              {labels.positiveEmpty}
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {report.positiveHabits.map((habit) => (
                <div key={habit.index} className="rounded-r-xl border border-l-4 border-[#DDE3DC] border-l-emerald-600 bg-white p-4 sm:p-5">
                  <h3 className="flex items-start gap-2 font-[var(--font-serif)] text-lg font-semibold text-[#17413D]">
                    <span className="mt-1 font-sans text-xs font-bold tracking-wider text-[#65736D]">
                      {String(habit.number).padStart(2, "0")}
                    </span>
                    <span>{habit.title}</span>
                  </h3>
                  <p className="mt-2 text-xs leading-5 text-[#65736D]">{habit.question}</p>
                  <p className="mt-2 text-sm font-medium leading-6 text-[#202522]">{habit.currentHabit}</p>
                  <div className="mt-3 rounded-lg bg-[#F7F9F7] p-3">
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#65736D]">{labels.whyItMatters}</p>
                    <p className="mt-1 text-sm leading-6 text-[#202522]">{habit.whyItMatters}</p>
                  </div>
                  <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs leading-5 text-emerald-900">
                    <span className="font-semibold">{language === "hi" ? "प्रोत्साहन" : "Encouragement"}:</span>{" "}
                    {habit.encouragement}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* G. 30-Day Improvement Plan */}
        <section>
          <SectionHeading
            letter="G"
            title={labels.thirtyDayHeading}
            intro={labels.thirtyDayIntro}
            language={language}
          />
          <div className="grid gap-4 md:grid-cols-2">
            {report.thirtyDayPlan.map((week) => (
              <WeekCard key={week.week} week={week} focusLabel={focusLabel} />
            ))}
          </div>
        </section>

        {/* H. Final Health Summary */}
        <section>
          <SectionHeading letter="H" title={labels.summaryHeading} language={language} />
          <dl className="overflow-hidden rounded-xl border border-[#DDE3DC] bg-white text-sm">
            {[
              { label: labels.summaryCurrent, content: <p className="leading-6">{report.finalSummary.currentAssessment}</p> },
              { label: labels.summaryDietary, content: <p className="leading-6">{report.finalSummary.majorDietaryConcerns}</p> },
              { label: labels.summaryPositive, content: <p className="leading-6">{report.finalSummary.positiveHabits}</p> },
              {
                label: labels.summaryPriority,
                content: (
                  <ul className="list-disc space-y-1.5 pl-5 leading-6">
                    {report.finalSummary.priorityImprovements.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                ),
              },
              { label: labels.summaryFollowUp, content: <p className="leading-6">{report.finalSummary.followUp}</p> },
            ].map((row, index) => (
              <div key={row.label} className={`grid gap-2 p-4 sm:grid-cols-[190px_minmax(0,1fr)] sm:gap-4 ${index > 0 ? "border-t border-[#E8ECE7]" : ""}`}>
                <dt className="font-bold leading-6 text-[#17413D]">{row.label}</dt>
                <dd className="min-w-0 text-[#202522]">{row.content}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Disclaimer */}
        <section className="rounded-xl border border-[#EEDDB8] bg-[#FDF8EC] p-4 text-[#5D4A23] sm:p-5">
          <h2 className="font-[var(--font-serif)] text-lg font-semibold text-[#6B501E]">{labels.disclaimerHeading}</h2>
          <p className="mt-1.5 text-xs leading-5 sm:text-[13px]">{report.disclaimer}</p>
        </section>

        <footer className="border-t border-[#E8ECE7] pt-4 text-center text-xs text-[#65736D]">
          {labels.reportPreparedBy} • {patient.assessmentId}
        </footer>
      </div>
    </article>
  );
}
