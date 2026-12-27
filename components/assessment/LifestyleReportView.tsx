"use client";

import type { ReactNode } from "react";
import type { LifestyleReport, ReportCircleColor } from "@/lib/lifestyle-report";

const GROUP_STYLE: Record<ReportCircleColor, { border: string; heading: string; dot: string }> = {
  red: { border: "border-l-[#C62828]", heading: "text-[#A1261D]", dot: "bg-[#C62828]" },
  green: { border: "border-l-[#2F7A5E]", heading: "text-[#1D6A4A]", dot: "bg-[#2F7A5E]" },
  yellow: { border: "border-l-[#D4A017]", heading: "text-[#8A5A12]", dot: "bg-[#E0A800]" },
};

const TONE_TEXT: Record<"green" | "yellow" | "red", string> = {
  green: "text-emerald-700",
  yellow: "text-amber-700",
  red: "text-red-700",
};

function SectionHeading({ children }: { children: ReactNode }) {
  return (
    <h2 className="border-l-4 border-[#17413D] bg-[#F1F5F1] px-4 py-3 font-[var(--font-serif)] text-xl font-semibold leading-tight text-[#17413D] sm:text-2xl">
      {children}
    </h2>
  );
}

export default function LifestyleReportView({ report }: { report: LifestyleReport }) {
  const { labels, overall, patient, health, circleGroups, resources, language } = report;

  const scoreText =
    language === "hi"
      ? `${labels.scoreOutOf} ${overall.score}`
      : `${overall.score} ${labels.scoreOutOf}`;

  const patientInfoItems: Array<{ label: string; value: ReactNode }> = [
    { label: labels.patientName, value: patient.name },
    { label: labels.age, value: patient.age != null ? String(patient.age) : "-" },
    { label: labels.gender, value: patient.gender || "-" },
    { label: labels.assessmentDate, value: patient.assessmentDateLabel },
    { label: labels.patientId, value: patient.patientCode },
    {
      label: labels.totalScore,
      value: (
        <>
          {scoreText} ({overall.percentage}%) — {overall.categoryLabel} (
          <span
            className={`inline-block h-3 w-3 rounded-full align-middle ${GROUP_STYLE[overall.status].dot}`}
            aria-hidden="true"
          />
          )
        </>
      ),
    },
  ];

  const yogaItem = resources.items.find((item) => item.key === "yogaSequence");
  const contactItems = resources.items.filter((item) => item.key !== "yogaSequence");

  return (
    <article
      className="overflow-hidden rounded-2xl border border-[#DDE3DC] bg-white text-[#202522] shadow-[0_8px_30px_rgba(23,65,61,0.06)]"
      aria-label={report.title}
      lang={language}
    >
      <header className="bg-[#17413D] px-5 py-6 text-white sm:px-8 sm:py-7">
        <h1 className="font-[var(--font-serif)] text-2xl font-semibold leading-tight sm:text-3xl">
          {report.title}
        </h1>
      </header>

      <div className="space-y-8 px-4 py-6 sm:px-8 sm:py-8">
        {/* A. Patient Information */}
        <section>
          <SectionHeading>
            A. {labels.patientInformation}
          </SectionHeading>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-[#202522] sm:text-[15px]">
            {patientInfoItems.map((item) => (
              <li key={item.label}>
                <strong className="font-semibold text-[#17413D]">{item.label}:</strong>{" "}
                {item.value}
              </li>
            ))}
          </ul>
        </section>

        {/* B. Vitals */}
        <section>
          <SectionHeading>
            B. {labels.healthHeading}
          </SectionHeading>
          {health.items.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-[#C8D0C8] bg-[#FAFBF9] p-4 text-sm leading-6 text-[#65736D]">
              {labels.healthEmpty}
            </p>
          ) : (
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-[#202522] sm:text-[15px]">
              {health.items.map((item) => (
                <li key={item.key} className="break-words">
                  <strong className="font-semibold text-[#17413D]">{item.label}:</strong>{" "}
                  {item.value}
                  {item.category && (
                    <span className={`font-medium ${TONE_TEXT[item.tone ?? "green"]}`}>
                      {" "}
                      ({item.category})
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* C. Lifestyle Assessment Summary */}
        <section>
          <SectionHeading>
            C. {labels.summaryHeading}
          </SectionHeading>

          <div className="mt-4 space-y-4">
            {circleGroups.map((group) => {
              const style = GROUP_STYLE[group.color];
              const items =
                group.items.length > 0 ? (
                  <ul className={`${group.key === "avoid" ? "mt-1.5" : "mt-2"} list-disc space-y-1 pl-5`}>
                    {group.items.map((item) => (
                      <li key={item.index}>{item.title}</li>
                    ))}
                  </ul>
                ) : null;

              if (group.key === "avoid") {
                return (
                  <article
                    key={group.key}
                    className={`rounded-xl border border-l-4 border-[#DDE3DC] ${style.border} bg-white p-4 sm:p-5`}
                  >
                    <h3 className={`flex items-center gap-2 font-[var(--font-serif)] text-lg font-semibold leading-snug sm:text-xl ${style.heading}`}>
                      <span
                        className={`inline-block h-4 w-4 shrink-0 rounded-full ${style.dot}`}
                        aria-hidden="true"
                      />
                      <span>{labels.avoidItemsHeading}</span>
                    </h3>
                    <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-6 text-[#202522]">
                      <li>
                        {labels.groupScoreLabel}: {group.score}/{group.maxScore} ({group.bandLabel})
                      </li>
                      <li>
                        {labels.adviceLabel}: {group.adviceHeading}
                        {items}
                      </li>
                    </ul>
                  </article>
                );
              }

              return (
                <article
                  key={group.key}
                  className={`rounded-xl border border-l-4 border-[#DDE3DC] ${style.border} bg-white p-4 sm:p-5`}
                >
                  <h3 className={`flex items-center gap-2 font-[var(--font-serif)] text-lg font-semibold leading-snug sm:text-xl ${style.heading}`}>
                    <span
                      className={`inline-block h-4 w-4 shrink-0 rounded-full ${style.dot}`}
                      aria-hidden="true"
                    />
                    <span>
                      {labels.groupScoreLabel}: {group.score}/{group.maxScore} ({group.bandLabel})
                    </span>
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-[#202522]">
                    {labels.adviceLabel}: {group.adviceHeading}:
                  </p>
                  {items}
                </article>
              );
            })}
          </div>
        </section>

        {/* Follow-up Yoga Sequence */}
        <section>
          <SectionHeading>{labels.followUpHeading}</SectionHeading>
          {yogaItem ? (
            <a
              href={yogaItem.href ?? yogaItem.value}
              target={yogaItem.value.startsWith("http") ? "_blank" : undefined}
              rel={yogaItem.value.startsWith("http") ? "noopener noreferrer" : undefined}
              className="mt-3 inline-block break-all text-sm font-semibold text-[#17413D] underline underline-offset-2 hover:text-[#2F7A5E] sm:text-[15px]"
            >
              {yogaItem.value}
            </a>
          ) : (
            <p className="mt-3 text-sm text-[#65736D]">-</p>
          )}
        </section>

        {/* Appointment & Contact Details */}
        <section>
          <SectionHeading>{resources.heading}</SectionHeading>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-[#202522] sm:text-[15px]">
            {contactItems.map((item) => (
              <li key={item.key} className="break-words">
                <strong className="font-semibold text-[#17413D]">{item.label}:</strong>{" "}
                {item.href ? (
                  <a
                    href={item.href}
                    target={item.href.startsWith("http") ? "_blank" : undefined}
                    rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined}
                    className="font-medium text-[#17413D] underline underline-offset-2 hover:text-[#2F7A5E]"
                  >
                    {item.value}
                  </a>
                ) : (
                  item.value
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* Important Note & Disclaimer */}
        <section className="rounded-xl border border-[#EEDDB8] bg-[#FDF8EC] p-4 text-[#5D4A23] sm:p-5">
          <h2 className="font-[var(--font-serif)] text-lg font-semibold text-[#6B501E]">
            {labels.disclaimerHeading}
          </h2>
          <p className="mt-1.5 text-xs leading-5 sm:text-[13px]">{report.disclaimer}</p>
        </section>
      </div>
    </article>
  );
}
