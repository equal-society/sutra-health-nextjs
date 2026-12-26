/**
 * Executable validation for the dynamic 21-point lifestyle report engine.
 *
 * Run: node scripts/sync-backend-report.mjs && node scripts/verify-lifestyle-report.mjs
 * (or `npm run verify-report`, which does both).
 *
 * It imports the same report modules used by the Next.js app and the Express
 * backend (synced into backend/src/report) and checks three response profiles,
 * missing-answer safety, config overrides, stored-answer round-trips (the
 * WhatsApp rebuild path) and WhatsApp message chunking.
 */
import assert from "node:assert/strict";
import { buildLifestyleReport } from "../backend/src/report/report-builder.js";
import { buildLifestyleReportText } from "../backend/src/report/report-text.js";
import {
  answersToStoredPoints,
  calculateLifestyleScore,
  getLifestyleCategory,
  normalizeLifestyleAnswers,
  parseYesNoAnswers,
  storedPointsToAnswers,
} from "../backend/src/report/lifestyle-report.js";
import { QUESTION_GUIDANCE } from "../backend/src/report/index.js";
import { LIFESTYLE_QUESTIONS } from "../backend/src/report/lifestyle-questions.js";
import { DEFAULT_RECOMMENDATION_CONFIG } from "../backend/src/report/recommendation-config.js";
import {
  normalizeWhatsAppRecipient,
  splitWhatsAppMessage,
  WHATSAPP_TEXT_LIMIT,
} from "../backend/src/lib/whatsappDelivery.js";

const patient = {
  name: "Test Patient",
  age: 36,
  gender: "Female",
  patientCode: "HLT-123456",
  assessmentId: "11111111-2222-3333-4444-555555555555",
  assessmentDate: "2026-12-26T10:00:00.000Z",
};

/** All 21 healthy answers: 0 (No) for habits to avoid, 1 (Yes) for habits to adopt. */
function healthyAnswers() {
  return Array.from({ length: 21 }, (_, index) => (index < 7 ? 0 : 1));
}

function answersWithUnhealthy(unhealthyIndices) {
  const unhealthy = new Set(unhealthyIndices);
  return healthyAnswers().map((answer, index) =>
    unhealthy.has(index) ? (answer === 1 ? 0 : 1) : answer,
  );
}

function expectedCategoryIds(unhealthyIndices) {
  const unhealthy = new Set(unhealthyIndices);
  const ids = [];
  for (const category of DEFAULT_RECOMMENDATION_CONFIG.categories) {
    const questionIndices = DEFAULT_RECOMMENDATION_CONFIG.questions
      .filter((question) => question.categoryId === category.id)
      .map((question) => question.questionIndex);
    if (questionIndices.some((index) => unhealthy.has(index))) ids.push(category.id);
  }
  return ids;
}

function normalizeKey(value) {
  return value
    .toLowerCase()
    .replace(/[\s\u00a0]+/g, " ")
    .replace(/[.।!]+$/u, "")
    .trim();
}

const profiles = [
  {
    name: "mostly healthy",
    unhealthyIndices: [0, 20],
    expectedScore: 19,
    expectedCategory: "GOOD",
  },
  {
    name: "mixed",
    unhealthyIndices: [0, 1, 4, 8, 11, 14, 17, 18],
    expectedScore: 13,
    expectedCategory: "AVERAGE",
  },
  {
    name: "mostly unhealthy",
    unhealthyIndices: [
      0, 1, 2, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 16, 17, 18, 19, 20,
    ],
    expectedScore: 3,
    expectedCategory: "POOR",
  },
];

const builtReports = new Map();

for (const profile of profiles) {
  const answers = answersWithUnhealthy(profile.unhealthyIndices);
  assert.deepEqual(parseYesNoAnswers(answers), answers);
  assert.equal(calculateLifestyleScore(answers), profile.expectedScore);
  assert.equal(getLifestyleCategory(profile.expectedScore), profile.expectedCategory);

  const report = buildLifestyleReport({
    answers,
    language: "en",
    patient,
  });
  const reportText = buildLifestyleReportText(report);
  const unhealthySet = new Set(profile.unhealthyIndices);
  const healthyIndices = answers
    .map((_, index) => index)
    .filter((index) => !unhealthySet.has(index));
  const expectedCategories = expectedCategoryIds(profile.unhealthyIndices);

  // Score + counts + summary.
  assert.equal(report.overall.score, profile.expectedScore, `${profile.name}: score`);
  assert.equal(report.overall.category, profile.expectedCategory, `${profile.name}: band`);
  assert.equal(report.overall.healthyCount, healthyIndices.length, `${profile.name}: healthy count`);
  assert.equal(
    report.overall.improvementCount,
    profile.unhealthyIndices.length,
    `${profile.name}: improvement count`,
  );
  assert.equal(report.overall.healthyCount + report.overall.improvementCount, 21);
  assert.ok(report.summary.statusText.length > 0);
  assert.ok(report.summary.improvementSummary.length > 0);
  assert.deepEqual(report.summary.focusAreas, report.recommendations.map((c) => c.title));

  // Recommendations: only triggered categories and only unhealthy indices.
  assert.deepEqual(
    report.recommendations.map((category) => category.id),
    expectedCategories,
    `${profile.name}: triggered categories`,
  );
  const itemIndices = report.recommendations.flatMap((category) =>
    category.items.map((item) => item.index),
  );
  assert.equal(
    new Set(itemIndices).size,
    itemIndices.length,
    `${profile.name}: each unhealthy item appears once`,
  );
  assert.deepEqual(
    [...itemIndices].sort((a, b) => a - b),
    [...profile.unhealthyIndices].sort((a, b) => a - b),
    `${profile.name}: recommendations exactly match unhealthy answers`,
  );
  for (const category of report.recommendations) {
    for (const item of category.items) {
      assert.ok(unhealthySet.has(item.index), `${profile.name}: healthy answer must not get advice`);
      assert.ok(item.title.trim().length > 0);
      assert.ok(item.advice.trim().length > 0);
      assert.ok(item.actions.length > 0, `${profile.name}: item ${item.index} must be actionable`);
      assert.ok(["high", "moderate"].includes(item.impact));
      assert.ok(item.priorityLabel.length > 0);
    }
  }

  // Every healthy answer should be represented in Positive Habits; unhealthy
  // ones must not appear there.
  assert.deepEqual(
    report.positiveHabits.map((habit) => habit.index).sort((a, b) => a - b),
    [...healthyIndices].sort((a, b) => a - b),
    `${profile.name}: positive habits match healthy answers`,
  );
  const positiveLabels = report.positiveHabits.map((habit) => normalizeKey(habit.label));
  assert.equal(new Set(positiveLabels).size, positiveLabels.length, `${profile.name}: unique positive labels`);

  // No duplicate advice or action strings across the whole report.
  const allAdvice = report.recommendations.flatMap((category) =>
    category.items.map((item) => normalizeKey(item.advice)),
  );
  assert.equal(new Set(allAdvice).size, allAdvice.length, `${profile.name}: no duplicate advice`);
  const allActions = report.recommendations.flatMap((category) =>
    category.items.flatMap((item) => item.actions.map((action) => normalizeKey(action))),
  );
  assert.equal(new Set(allActions).size, allActions.length, `${profile.name}: no duplicate actions`);
  assert.equal(
    new Set(allActions).size,
    allActions.length,
    `${profile.name}: no repeated action across items`,
  );

  // Next steps only cover triggered categories and always include follow-up.
  assert.deepEqual(
    report.nextSteps.steps.map((step) => step.categoryId),
    expectedCategories,
    `${profile.name}: next steps categories`,
  );
  assert.ok(report.nextSteps.followUp.length > 0);
  if (expectedCategories.length === 0) {
    assert.equal(report.nextSteps.steps.length, 0);
    assert.equal(report.positiveHabits.length, 21);
    assert.match(reportText, /No improvement areas were identified/);
  }

  // No original question text, Yes/No labels or response-restating text.
  const reportLines = reportText.split("\n").map((line) => line.trim());
  const lineSet = new Set(reportLines);
  for (const question of LIFESTYLE_QUESTIONS) {
    assert.equal(
      lineSet.has(question.en),
      false,
      `${profile.name}: question text leaked as its own line`,
    );
    assert.equal(
      lineSet.has(question.hi),
      false,
      `${profile.name}: Hindi question text leaked as its own line`,
    );
    assert.ok(
      !reportLines.some(
        (line) =>
          line.includes(question.en) &&
          (line.startsWith("Question") || line.startsWith(`${LIFESTYLE_QUESTIONS.indexOf(question) + 1}.`)),
      ),
      `${profile.name}: numbered question leaked`,
    );
  }
  assert.equal(/\b(?:Yes|No)\b/.test(reportText), false, `${profile.name}: Yes/No label leaked`);
  assert.equal(/\b(?:हाँ|नहीं)\b/u.test(reportText), false, `${profile.name}: Hindi Yes/No label leaked`);
  for (const index of profile.unhealthyIndices) {
    const assessmentCopy = QUESTION_GUIDANCE[index].improve.assessment.en;
    assert.ok(
      !reportText.includes(assessmentCopy),
      `${profile.name}: response-restating assessment leaked for Q${index}`,
    );
    assert.ok(
      !JSON.stringify(report.recommendations).includes(assessmentCopy),
      `${profile.name}: response-restating assessment in recommendations for Q${index}`,
    );
  }
  for (const index of healthyIndices) {
    const advice = QUESTION_GUIDANCE[index].improve.advice.en;
    assert.ok(
      !reportText.includes(advice),
      `${profile.name}: improvement advice leaked for healthy Q${index}`,
    );
    const guidanceCategory = DEFAULT_RECOMMENDATION_CONFIG.questions.find(
      (question) => question.questionIndex === index,
    )?.categoryId;
    assert.ok(guidanceCategory);
  }
  for (const index of profile.unhealthyIndices.filter((i) => i === 13)) {
    // Q13 has a configured override so its report advice matches the override.
    assert.ok(reportText.includes(DEFAULT_RECOMMENDATION_CONFIG.questions.find((q) => q.questionIndex === index).adviceOverride.en));
  }

  // Every recommendation/positive-habit/next-step rendered by the website data
  // model is present in the plain-text WhatsApp report.
  for (const category of report.recommendations) {
    assert.ok(reportText.includes(category.title), `${profile.name}: category title in text`);
    for (const item of category.items) {
      assert.ok(reportText.includes(item.title), `${profile.name}: item title in text`);
      assert.ok(reportText.includes(item.advice), `${profile.name}: item advice in text`);
      assert.ok(reportText.includes(item.priorityLabel), `${profile.name}: priority in text`);
      for (const action of item.actions) {
        assert.ok(reportText.includes(action), `${profile.name}: action in text`);
      }
    }
  }
  for (const habit of report.positiveHabits) {
    assert.ok(reportText.includes(habit.label), `${profile.name}: positive habit in text`);
  }
  for (const step of report.nextSteps.steps) {
    assert.ok(reportText.includes(step.title));
    assert.ok(reportText.includes(step.detail));
  }
  assert.ok(reportText.includes(report.nextSteps.followUp));
  assert.ok(reportText.includes(report.summary.improvementSummary));

  // Simulate the stored DB round-trip used by the WhatsApp send route and admin
  // viewer: stored healthy-point array -> raw answers -> rebuilt report/text.
  const storedPoints = answersToStoredPoints(answers);
  assert.equal(storedPoints.length, 21);
  const restoredAnswers = storedPointsToAnswers(storedPoints);
  assert.deepEqual(restoredAnswers, answers, `${profile.name}: stored answers round-trip`);
  const rebuiltReport = buildLifestyleReport({
    answers: restoredAnswers,
    language: "en",
    patient,
  });
  assert.deepEqual(rebuiltReport, report, `${profile.name}: rebuilt website report matches`);
  assert.equal(
    buildLifestyleReportText(rebuiltReport),
    reportText,
    `${profile.name}: WhatsApp text equals website report text`,
  );

  // WhatsApp chunking keeps the full report intact and each message under limit.
  assert.ok(reportText.length > 0);
  const chunks = splitWhatsAppMessage(reportText);
  assert.ok(chunks.length >= 1);
  for (const chunk of chunks) {
    assert.ok(chunk.length <= WHATSAPP_TEXT_LIMIT, `${profile.name}: WhatsApp chunk too long`);
  }
  assert.equal(chunks.join("\n"), reportText.replace(/\r\n/g, "\n"), `${profile.name}: chunks preserve report`);

  builtReports.set(profile.name, { report, reportText });
  console.log(
    `✓ ${profile.name}: score ${report.overall.score}/21 (${report.overall.category}), ` +
      `${report.recommendations.length} categories, ${itemIndices.length} recommendations, ` +
      `${report.positiveHabits.length} positive habits, ${reportText.length} chars`,
  );
}

// Different response profiles must produce materially different reports.
const texts = [...builtReports.values()].map((entry) => entry.reportText);
assert.equal(new Set(texts).size, 3, "reports must differ across response profiles");
const recommendationSignatures = [...builtReports.values()].map((entry) =>
  entry.report.recommendations
    .flatMap((category) => category.items.map((item) => `${item.index}:${item.advice}`))
    .join("|"),
);
assert.equal(new Set(recommendationSignatures).size, 3, "recommendations must differ across profiles");
console.log("✓ reports and recommendations differ across all three profiles");

// All-healthy profile: no improvement advice, positive habits for all 21.
{
  const report = buildLifestyleReport({
    answers: healthyAnswers(),
    language: "en",
    patient,
  });
  const text = buildLifestyleReportText(report);
  assert.equal(report.overall.score, 21);
  assert.equal(report.overall.category, "GOOD");
  assert.equal(report.recommendations.length, 0);
  assert.equal(report.nextSteps.steps.length, 0);
  assert.equal(report.positiveHabits.length, 21);
  assert.ok(text.includes("No improvement areas were identified"));
  for (let index = 0; index < 21; index += 1) {
    assert.ok(!text.includes(QUESTION_GUIDANCE[index].improve.advice.en));
  }
  console.log("✓ all-healthy profile: no recommendations, all 21 positive habits");
}

// Missing / incomplete responses are skipped safely.
{
  const partial = [1, 0, undefined, null, 0, 0, 0, 1, 1, 1];
  const normalized = normalizeLifestyleAnswers(partial);
  assert.equal(normalized.length, 21);
  assert.equal(normalized[0], 1);
  assert.equal(normalized[1], 0);
  assert.equal(normalized[2], null);
  assert.equal(normalized[20], null);
  const report = buildLifestyleReport({
    answers: partial,
    language: "en",
    patient,
  });
  assert.equal(report.overall.improvementCount, 1); // index 0 only
  assert.equal(report.overall.healthyCount, 7); // known healthy entries
  assert.deepEqual(
    report.recommendations.flatMap((c) => c.items.map((item) => item.index)),
    [0],
  );
  assert.ok(report.positiveHabits.every((habit) => habit.index !== 0));
  assert.ok(report.positiveHabits.every((habit) => habit.index !== 2));
  assert.doesNotThrow(() => buildLifestyleReport({ answers: [], language: "en", patient }));
  assert.doesNotThrow(() =>
    buildLifestyleReport({ answers: new Array(21).fill(undefined), language: "en", patient }),
  );
  // Legacy invalid stored shape is rejected (returns null, no throw).
  assert.equal(storedPointsToAnswers([1, 0, 1]), null);
  assert.equal(storedPointsToAnswers("not-json"), null);
  console.log("✓ missing/incomplete responses handled safely");
}

// Config overrides are respected by the recommendation engine.
{
  const custom = structuredClone(DEFAULT_RECOMMENDATION_CONFIG);
  custom.categories[0].title = { en: "Custom Food Category", hi: "कस्टम भोजन श्रेणी" };
  const q0 = custom.questions.find((question) => question.questionIndex === 0);
  q0.titleOverride = { en: "Custom Fried Food Title", hi: "कस्टम तला-भुना शीर्षक" };
  q0.priorityOverride = "moderate";
  q0.adviceOverride = { en: "Custom advice for fried foods.", hi: "तले भोजन के लिए कस्टम सलाह।" };
  q0.actionsOverride = {
    en: ["Custom action one", "Custom action two"],
    hi: ["कस्टम कदम एक", "कस्टम कदम दो"],
  };
  const report = buildLifestyleReport(
    {
      answers: answersWithUnhealthy([0]),
      language: "en",
      patient,
    },
    custom,
  );
  assert.equal(report.recommendations.length, 1);
  assert.equal(report.recommendations[0].title, "Custom Food Category");
  const item = report.recommendations[0].items[0];
  assert.equal(item.title, "Custom Fried Food Title");
  assert.equal(item.impact, "moderate");
  assert.equal(item.advice, "Custom advice for fried foods.");
  assert.deepEqual(item.actions, ["Custom action one", "Custom action two"]);
  const hiReport = buildLifestyleReport(
    {
      answers: answersWithUnhealthy([0]),
      language: "hi",
      patient,
    },
    custom,
  );
  assert.equal(hiReport.recommendations[0].title, "कस्टम भोजन श्रेणी");
  assert.equal(hiReport.recommendations[0].items[0].advice, "तले भोजन के लिए कस्टम सलाह।");
  assert.ok(buildLifestyleReportText(hiReport).includes("रोगी की जानकारी"));
  console.log("✓ configurable recommendation overrides work (English + Hindi)");
}

// Phone normalization and long-message splitting for WhatsApp delivery.
{
  assert.equal(normalizeWhatsAppRecipient("9876543210"), "919876543210");
  assert.equal(normalizeWhatsAppRecipient("+91 98765 43210"), "919876543210");
  assert.equal(normalizeWhatsAppRecipient("091-9876543210"), "919876543210");
  assert.equal(normalizeWhatsAppRecipient("12345"), null);
  const longText = Array.from({ length: 300 }, (_, i) => `Line ${i + 1}: ${"detail ".repeat(4)}`).join("\n");
  assert.ok(longText.length > WHATSAPP_TEXT_LIMIT);
  const chunks = splitWhatsAppMessage(longText);
  assert.ok(chunks.length >= 2);
  assert.ok(chunks.every((chunk) => chunk.length <= WHATSAPP_TEXT_LIMIT));
  assert.equal(chunks.join("\n"), longText);
  console.log("✓ WhatsApp recipient normalization and long-report chunking");
}

console.log("\nAll lifestyle report validation checks passed.");
