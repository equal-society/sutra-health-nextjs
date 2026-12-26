"use client";

import type { LifestyleReport, ReportAdviceItem } from "@/lib/lifestyle-report";

function SectionHeading({
  letter,
  title,
  intro,
  language,
}: {
  letter: string;
  title: string;
  intro?: string;
  language: "en" | "hi";
}) {
  return (
    <div className="mb-5 border-l-4 border-[#17413D] bg-[#F1F5F1] px-4 py-4 sm:px-5">
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#65736D]">
        <span>{language === "hi" ? `खंड ${letter}` : `Section ${letter}`}</span>
      </div>
      <h2 className="mt-1 font-[var(--font-serif)] text-2xl font-semibold leading-tight text-[#17413D] sm:text-[28px]">
        {title}
      </h2>
      {intro && <p className="mt-2 max-w-4xl text-sm leading-6 text-[#65736D]">{intro}</p>}
    </div>
  );
}

const TONE_BADGE: Record<"green" | "yellow" | "red", string> = {
  green: "border-emerald-200 bg-emerald-50 text-emerald-800",
  yellow: "border-amber-200 bg-amber-50 text-amber-800",
  red: "border-red-200 bg-red-50 text-red-800",
};

function AdviceCard({ item }: { item: ReportAdviceItem }) {
  return (
    <article className="rounded-r-xl border border-l-4 border-[#DDE3DC] border-l-amber-500 bg-white p-4 shadow-[0_1px_2px_rgba(32,37,34,0.04)] sm:p-5">
      <h4 className="font-[var(--font-serif)] text-lg font-semibold leading-snug text-[#17413D]">
        {item.title}
      </h4>
      <div className="mt-3 rounded-lg bg-[#F7F9F7] p-3 sm:p-4">
        <p className="text-sm leading-6 text-[#202522]">{item.advice}</p>
      </div>
    </article>
  );
}

export default function LifestyleReportView({ report }: { report: LifestyleReport }) {
  const { labels, overall, patient, health, summary, advice, resources, language } = report;
  const statusClasses =
    overall.status === "green"
      ? {
          badge: "border-emerald-200 bg-emerald-50 text-emerald-800",
          bar: "bg-emerald-700",
        }
      : overall.status === "yellow"
        ? {
            badge: "border-amber-200 bg-amber-50 text-amber-800",
            bar: "bg-amber-500",
          }
        : {
            badge: "border-red-200 bg-red-50 text-red-800",
            bar: "bg-red-700",
          };

  const patientDetails = [
    { label: labels.patientName, value: patient.name },
    { label: labels.age, value: patient.age != null ? String(patient.age) : "-" },
    { label: labels.gender, value: patient.gender || "-" },
    { label: labels.assessmentDate, value: patient.assessmentDateLabel },
    { label: labels.assessmentId, value: patient.assessmentId },
    { label: labels.patientId, value: patient.patientCode },
  ];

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
          <div className="mt-4 rounded-xl border border-[#DDE3DC] bg-white p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-end gap-3">
                <p className="font-[var(--font-serif)] text-5xl font-semibold leading-none text-[#17413D]">
                  {overall.score}
                  <span className="font-sans text-base font-medium text-[#65736D]"> / {overall.maxScore}</span>
                </p>
                <div className="pb-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#65736D]">
                    {labels.totalScore}
                  </p>
                  <p className="text-sm text-[#65736D]">{overall.percentage}%</p>
                </div>
              </div>
              <span
                className={`inline-flex w-fit items-center rounded-full border px-4 py-1.5 text-xs font-bold uppercase tracking-[0.1em] ${statusClasses.badge}`}
              >
                {labels.category}: {overall.categoryLabel}
              </span>
            </div>
            <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-[#EDF0EC]" aria-hidden="true">
              <div className={`h-3 rounded-full ${statusClasses.bar}`} style={{ width: `${overall.percentage}%` }} />
            </div>
          </div>
        </section>

        {/* B. Health Assessment */}
        <section>
          <SectionHeading letter="B" title={labels.healthHeading} language={language} />
          {health.items.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#C8D0C8] bg-[#FAFBF9] p-5 text-sm leading-6 text-[#65736D]">
              {labels.healthEmpty}
            </p>
          ) : (
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {health.items.map((item) => (
                <div
                  key={item.key}
                  className={`rounded-xl border border-[#E8ECE7] bg-[#FAFBF9] px-4 py-3 ${
                    item.wide ? "sm:col-span-2 lg:col-span-3" : ""
                  }`}
                >
                  <dt className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#65736D]">
                    {item.label}
                  </dt>
                  <dd className="mt-1 flex flex-wrap items-center gap-2 break-words text-sm font-semibold text-[#202522]">
                    <span>{item.value}</span>
                    {item.category && (
                      <span
                        className={`inline-flex w-fit items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                          TONE_BADGE[item.tone ?? "green"]
                        }`}
                      >
                        {item.category}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        {/* C. Lifestyle Assessment Summary */}
        <section>
          <SectionHeading letter="C" title={labels.summaryHeading} language={language} />
          <div className="rounded-xl border border-[#DDE3DC] bg-white p-4 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-semibold text-[#17413D]">{overall.title}</p>
              <span
                className={`inline-flex w-fit items-center rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] ${statusClasses.badge}`}
              >
                {labels.statusLabel}: {overall.categoryLabel}
              </span>
            </div>
            <p className="mt-3 rounded-lg border-l-4 border-[#91A298] bg-[#F7F9F7] px-4 py-3 text-sm leading-6 text-[#202522]">
              {summary.statusText}
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-[#E7E2D7] bg-[#F7F5EF] px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#65736D]">
                  {labels.healthyHabitsCount}
                </p>
                <p className="mt-1 text-2xl font-bold text-[#17413D]">
                  {overall.healthyCount}{" "}
                  <span className="text-sm font-medium text-[#65736D]"> / {overall.maxScore}</span>
                </p>
              </div>
              <div className="rounded-lg border border-[#E7E2D7] bg-[#F7F5EF] px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#65736D]">
                  {labels.improvementAreasCount}
                </p>
                <p className="mt-1 text-2xl font-bold text-[#17413D]">
                  {overall.improvementCount}{" "}
                  <span className="text-sm font-medium text-[#65736D]"> / {overall.maxScore}</span>
                </p>
              </div>
            </div>
            <p className="mt-4 rounded-lg border border-[#E8ECE7] bg-[#FAFBF9] px-4 py-3 text-sm font-medium leading-6 text-[#202522]">
              {summary.improvementSummary}
            </p>
          </div>
        </section>

        {/* D. Basic Health Advice */}
        <section>
          <SectionHeading
            letter="D"
            title={labels.adviceHeading}
            intro={advice.length > 0 ? report.adviceIntro : undefined}
            language={language}
          />
          {advice.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#C8D0C8] bg-[#FAFBF9] p-5 text-sm leading-6 text-[#2F7A5E]">
              {labels.adviceEmpty}
            </p>
          ) : (
            <div className="space-y-4">
              {advice.map((item) => (
                <AdviceCard key={item.index} item={item} />
              ))}
            </div>
          )}
        </section>

        {/* E. Positive Health Habits */}
        <section>
          <SectionHeading letter="E" title={labels.positiveHeading} language={language} />
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm font-medium leading-6 text-emerald-800">
            {report.positiveMessage}
          </p>
        </section>

        {/* F. Next Steps */}
        <section>
          <SectionHeading letter="F" title={labels.nextStepsHeading} language={language} />
          <p className="rounded-xl border border-[#DDE3DC] bg-[#F7F9F7] p-4 text-sm leading-6 text-[#202522] sm:p-5">
            {report.nextStepsMessage}
          </p>
        </section>

        {/* G. Useful Links & Contact */}
        <section>
          <SectionHeading letter="G" title={labels.resourcesHeading} language={language} />
          <ul className="grid gap-3 sm:grid-cols-2">
            {resources.items.map((item) => (
              <li
                key={item.key}
                className="rounded-xl border border-[#E8ECE7] bg-[#FAFBF9] px-4 py-3"
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#65736D]">
                  {item.label}
                </p>
                {item.href ? (
                  <a
                    href={item.href}
                    target={item.href.startsWith("http") ? "_blank" : undefined}
                    rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined}
                    className="mt-1 inline-block break-all text-sm font-semibold text-[#17413D] underline underline-offset-2 hover:text-[#2F7A5E]"
                  >
                    {item.value}
                  </a>
                ) : (
                  <p className="mt-1 break-words text-sm font-semibold text-[#202522]">
                    {item.value}
                  </p>
                )}
              </li>
            ))}
          </ul>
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
