/**
 * Executable validation for the simplified 21-point lifestyle report engine.
 *
 * Run: node scripts/sync-backend-report.mjs && node scripts/verify-lifestyle-report.mjs
 * (or `npm run verify-report`, which does both).
 *
 * Checks three response profiles (mostly healthy, mixed, mostly unhealthy),
 * all-healthy and all-unhealthy edge cases, missing-answer safety, English and
 * Hindi output, stored-answer round-trips (the WhatsApp rebuild path) and
 * WhatsApp message chunking. Unhealthy answers must receive short basic advice
 * only; healthy answers must only get a "You are doing good" acknowledgement.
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

const health = {
  systolicBp: 118,
  diastolicBp: 76,
  heartRate: 72,
  weightKg: 65,
  heightCm: 165,
  bloodSugar: "Fasting 96 mg/dL",
  existingHealthConditions: "None",
  currentSymptoms: "Mild fatigue",
  additionalNotes: "Annual screening",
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

  const report = buildLifestyleReport({ answers, language: "en", patient, health });
  const reportText = buildLifestyleReportText(report);
  const unhealthySet = new Set(profile.unhealthyIndices);
  const healthyIndices = answers
    .map((_, index) => index)
    .filter((index) => !unhealthySet.has(index));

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
  assert.ok(report.adviceIntro.length > 0);
  assert.ok(report.adviceIntro.includes(patient.name), `${profile.name}: intro is personalised`);
  assert.ok(
    report.adviceIntro.includes(String(profile.unhealthyIndices.length)),
    `${profile.name}: intro includes unhealthy count`,
  );
  assert.ok(report.nextStepsMessage.length > 0);

  // Recorded health assessment (vitals, BMI and medical history) is included.
  assert.ok(reportText.includes(`*B. ${report.labels.healthHeading}*`));
  const healthByKey = new Map(report.health.items.map((item) => [item.key, item]));
  assert.equal(healthByKey.get("bloodPressure")?.value, "118/76 mmHg");
  assert.equal(healthByKey.get("bloodPressure")?.category, "Normal");
  assert.equal(healthByKey.get("heartRate")?.value, "72 BPM");
  assert.equal(healthByKey.get("heartRate")?.category, "Normal");
  assert.equal(healthByKey.get("weight")?.value, "65 kg");
  assert.equal(healthByKey.get("height")?.value, "165 cm");
  assert.equal(healthByKey.get("bmi")?.value, "23.88");
  assert.equal(healthByKey.get("bmi")?.category, "Healthy Weight");
  assert.equal(healthByKey.get("bloodSugar")?.value, "Fasting 96 mg/dL");
  assert.equal(healthByKey.get("existingConditions")?.value, "None");
  assert.equal(healthByKey.get("currentSymptoms")?.value, "Mild fatigue");
  assert.equal(healthByKey.get("additionalNotes")?.value, "Annual screening");
  for (const item of report.health.items) {
    assert.ok(reportText.includes(item.value), `${profile.name}: health value in text`);
    if (item.category) {
      assert.ok(reportText.includes(item.category), `${profile.name}: health category in text`);
    }
  }

  // Bottom-of-report links and contact details are present in website and text.
  assert.ok(reportText.includes(`*G. ${report.labels.resourcesHeading}*`));
  const resourceUrls = [
    "https://www.lifequality.org.in/services/therapeutic-yoga/yoga-asana-protocol",
    "https://www.youtube.com/@sutra-health",
    "https://www.instagram.com/sutrahealth/",
    "https://appointment-app-taupe-six.vercel.app/",
    "https://www.lifequality.org.in",
    "https://forms.gle/kGXPdY6MzAgx367d9",
  ];
  for (const url of resourceUrls) {
    const item = report.resources.items.find((resource) => resource.value === url);
    assert.ok(item, `${profile.name}: resource link missing ${url}`);
    assert.equal(item.href, url, `${profile.name}: resource href ${url}`);
  }
  const contact = report.resources.items.find((item) => item.key === "contact");
  assert.equal(contact?.value, "9013103676");
  assert.equal(contact?.href, "tel:+919013103676");
  for (const item of report.resources.items) {
    assert.ok(
      reportText.includes(`${item.label}: ${item.value}`),
      `${profile.name}: resource in text (${item.key})`,
    );
  }

  // Basic advice exists only for unhealthy answers, in assessment order.
  assert.deepEqual(
    report.advice.map((item) => item.index),
    [...profile.unhealthyIndices].sort((a, b) => a - b),
    `${profile.name}: advice exactly matches unhealthy answers`,
  );
  for (const item of report.advice) {
    const guidance = QUESTION_GUIDANCE[item.index];
    assert.ok(unhealthySet.has(item.index), `${profile.name}: healthy answer must not get advice`);
    assert.ok(item.title.trim().length > 0);
    assert.ok(
      item.advice.includes(guidance.improve.quickAction.en),
      `${profile.name}: item ${item.index} must include the basic action`,
    );
    assert.ok(
      !item.advice.includes(guidance.improve.advice.en),
      `${profile.name}: item ${item.index} must not use long detailed advice`,
    );
    assert.ok(item.advice.length <= 400, `${profile.name}: basic advice should stay short`);
  }
  const allAdvice = report.advice.map((item) => normalizeKey(item.advice));
  assert.equal(new Set(allAdvice).size, allAdvice.length, `${profile.name}: no duplicate advice`);

  // Healthy answers get only a "You are doing good" acknowledgement.
  if (healthyIndices.length > 0) {
    assert.match(report.positiveMessage, /You are doing good/, `${profile.name}: positive acknowledgement`);
    assert.ok(
      report.positiveMessage.includes(String(healthyIndices.length)),
      `${profile.name}: healthy count acknowledged`,
    );
    assert.ok(reportText.includes(report.positiveMessage));
  } else {
    assert.equal(report.positiveMessage, report.labels.positiveEmpty);
  }

  // Every advice item, acknowledgement and follow-up appears in the plain-text
  // WhatsApp report so website data and WhatsApp text stay in parity.
  for (const item of report.advice) {
    assert.ok(reportText.includes(item.title), `${profile.name}: advice title in text`);
    assert.ok(reportText.includes(item.advice), `${profile.name}: basic advice in text`);
  }
  assert.ok(reportText.includes(report.adviceIntro));
  assert.ok(reportText.includes(report.positiveMessage));
  assert.ok(reportText.includes(report.nextStepsMessage));
  assert.ok(reportText.includes(report.summary.improvementSummary));
  assert.ok(reportText.includes(report.summary.statusText));

  // Women/healthy items must not receive advice in the text.
  for (const index of healthyIndices) {
    const guidance = QUESTION_GUIDANCE[index];
    assert.ok(
      !reportText.includes(guidance.improve.quickAction.en),
      `${profile.name}: basic advice leaked for healthy Q${index}`,
    );
    assert.ok(
      !reportText.includes(guidance.improve.advice.en),
      `${profile.name}: improvement advice leaked for healthy Q${index}`,
    );
  }

  // No original question text, answer labels or response-restating text.
  const reportLines = reportText.split("\n").map((line) => line.trim());
  const lineSet = new Set(reportLines);
  for (const question of LIFESTYLE_QUESTIONS) {
    assert.equal(lineSet.has(question.en), false, `${profile.name}: question text leaked as its own line`);
    assert.equal(lineSet.has(question.hi), false, `${profile.name}: Hindi question leaked as its own line`);
  }
  for (const item of report.advice) {
    assert.ok(
      !LIFESTYLE_QUESTIONS.some((question) => question.en === item.title || question.hi === item.title),
      `${profile.name}: advice title repeats question text`,
    );
  }
  assert.equal(/^\s*(?:Yes|No)\s*$/m.test(reportText), false, `${profile.name}: Yes/No label leaked`);
  assert.ok(!/^Answer:/m.test(reportText), `${profile.name}: answer label leaked`);
  for (const index of profile.unhealthyIndices) {
    const assessmentCopy = QUESTION_GUIDANCE[index].improve.assessment.en;
    assert.ok(
      !reportText.includes(assessmentCopy),
      `${profile.name}: response-restating assessment leaked for Q${index}`,
    );
  }

  // Old complex sections (priority badges, action-step lists) are gone.
  assert.equal("recommendations" in report, false);
  assert.equal("nextSteps" in report, false);
  assert.equal("positiveHabits" in report, false);
  assert.ok(!/High priority|Moderate priority|Action steps/.test(reportText));

  // Stored DB round-trip used by the WhatsApp send route and admin viewer.
  const storedPoints = answersToStoredPoints(answers);
  assert.equal(storedPoints.length, 21);
  const restoredAnswers = storedPointsToAnswers(storedPoints);
  assert.deepEqual(restoredAnswers, answers, `${profile.name}: stored answers round-trip`);
  const rebuiltReport = buildLifestyleReport({
    answers: restoredAnswers,
    language: "en",
    patient,
    health,
  });
  assert.deepEqual(rebuiltReport, report, `${profile.name}: rebuilt website report matches`);
  assert.equal(
    buildLifestyleReportText(rebuiltReport),
    reportText,
    `${profile.name}: WhatsApp text equals website report text`,
  );

  // WhatsApp chunking keeps the full report intact and each message under limit.
  const chunks = splitWhatsAppMessage(reportText);
  assert.ok(chunks.length >= 1);
  for (const chunk of chunks) {
    assert.ok(chunk.length <= WHATSAPP_TEXT_LIMIT, `${profile.name}: WhatsApp chunk too long`);
  }
  assert.equal(
    chunks.join("\n"),
    reportText.replace(/\r\n/g, "\n"),
    `${profile.name}: chunks preserve report`,
  );

  builtReports.set(profile.name, { report, reportText });
  console.log(
    `✓ ${profile.name}: score ${report.overall.score}/21 (${report.overall.category}), ` +
      `${report.advice.length} basic advice item(s), ${healthyIndices.length} healthy, ` +
      `${reportText.length} chars`,
  );
}

// Different response profiles must produce materially different reports.
const texts = [...builtReports.values()].map((entry) => entry.reportText);
assert.equal(new Set(texts).size, 3, "reports must differ across response profiles");
const adviceSignatures = [...builtReports.values()].map((entry) =>
  entry.report.advice.map((item) => `${item.index}:${item.advice}`).join("|"),
);
assert.equal(new Set(adviceSignatures).size, 3, "basic advice must differ across profiles");

// The same unhealthy habit must receive different, answer-aware advice based
// on the patient's overall profile and related unhealthy habits.
{
  const reports = [...builtReports.values()].map((entry) => entry.report);
  const q0Advice = reports.map((report) => report.advice.find((item) => item.index === 0)?.advice);
  assert.ok(q0Advice.every(Boolean));
  assert.equal(new Set(q0Advice).size, 3, "Q0 advice must differ across the three profiles");
  assert.ok(q0Advice[0].startsWith("Small improvement to try:"));
  assert.ok(q0Advice[1].startsWith("Basic step to try:"));
  assert.ok(q0Advice[2].startsWith("Start with this small step:"));
  const mostlyHealthy = builtReports.get("mostly healthy").report;
  const mixed = builtReports.get("mixed").report;
  const mostlyUnhealthy = builtReports.get("mostly unhealthy").report;
  assert.ok(!mostlyHealthy.advice.find((item) => item.index === 0).advice.includes("Oils & fats"));
  assert.ok(!mixed.advice.find((item) => item.index === 0).advice.includes("Oils & fats"));
  assert.ok(
    mostlyUnhealthy.advice.find((item) => item.index === 0).advice.includes("Oils & fats"),
    "related unhealthy habits must be linked dynamically",
  );
}
console.log("✓ reports and basic advice differ across all three profiles with answer-aware wording");

// All-healthy profile: no advice, only "You are doing good".
{
  const report = buildLifestyleReport({ answers: healthyAnswers(), language: "en", patient });
  const text = buildLifestyleReportText(report);
  assert.equal(report.overall.score, 21);
  assert.equal(report.overall.category, "GOOD");
  assert.equal(report.advice.length, 0);
  assert.equal(report.positiveMessage.startsWith("You are doing good"), true);
  assert.equal(report.nextStepsMessage.startsWith("You are doing good"), true);
  assert.ok(text.includes(report.labels.adviceEmpty));
  for (let index = 0; index < 21; index += 1) {
    assert.ok(!text.includes(QUESTION_GUIDANCE[index].improve.advice.en));
    assert.ok(!text.includes(QUESTION_GUIDANCE[index].improve.quickAction.en));
  }
  console.log("✓ all-healthy profile: no advice, only 'You are doing good'");
}

// All-unhealthy profile: basic advice for all 21, no false "doing good" claim.
{
  const allUnhealthy = answersWithUnhealthy(Array.from({ length: 21 }, (_, index) => index));
  const report = buildLifestyleReport({ answers: allUnhealthy, language: "en", patient });
  const text = buildLifestyleReportText(report);
  assert.equal(report.overall.score, 0);
  assert.equal(report.overall.category, "POOR");
  assert.equal(report.advice.length, 21);
  assert.equal(report.positiveMessage, report.labels.positiveEmpty);
  assert.ok(!/You are doing good\.? You already follow/.test(text));
  assert.equal("positiveHabits" in report, false);
  console.log("✓ all-unhealthy profile: 21 basic advice items, no positive habit claim");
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
  const report = buildLifestyleReport({ answers: partial, language: "en", patient });
  assert.equal(report.overall.improvementCount, 1);
  assert.equal(report.overall.healthyCount, 7);
  assert.deepEqual(report.advice.map((item) => item.index), [0]);
  assert.doesNotThrow(() => buildLifestyleReport({ answers: [], language: "en", patient }));
  assert.doesNotThrow(() =>
    buildLifestyleReport({ answers: new Array(21).fill(undefined), language: "en", patient }),
  );
  assert.equal(storedPointsToAnswers([1, 0, 1]), null);
  assert.equal(storedPointsToAnswers("not-json"), null);

  // Missing health data is safe and shows a clear empty state.
  const noHealth = buildLifestyleReport({ answers: partial, language: "en", patient });
  assert.equal(noHealth.health.items.length, 0);
  assert.ok(buildLifestyleReportText(noHealth).includes(noHealth.labels.healthEmpty));

  // Partial health data calculates BMI automatically and flags high BP.
  const partialHealth = buildLifestyleReport({
    answers: healthyAnswers(),
    language: "en",
    patient,
    health: { systolicBp: 145, diastolicBp: 92, weightKg: 80, heightCm: 170 },
  });
  const partialItems = new Map(partialHealth.health.items.map((item) => [item.key, item]));
  assert.equal(partialItems.get("bloodPressure")?.category, "Stage 2 Hypertension");
  assert.equal(partialItems.get("bloodPressure")?.tone, "red");
  assert.equal(partialItems.get("bmi")?.value, "27.68");
  assert.equal(partialItems.get("bmi")?.category, "Overweight");
  assert.equal(partialItems.get("heartRate"), undefined);
  console.log("✓ missing/incomplete responses and health data handled safely");
}

// Hindi output uses localized basic advice and the Hindi "doing good" message.
{
  const answers = answersWithUnhealthy([0, 8, 17]);
  const report = buildLifestyleReport({
    answers,
    language: "hi",
    patient,
    health: {
      systolicBp: 150,
      diastolicBp: 95,
      heartRate: 112,
      weightKg: 60,
      heightCm: 160,
    },
  });
  const text = buildLifestyleReportText(report);
  assert.ok(text.includes("रोगी की जानकारी"));
  assert.ok(text.includes("*B. स्वास्थ्य मूल्यांकन*"));
  assert.ok(text.includes("रक्तचाप"));
  assert.ok(text.includes("चरण 2 उच्च रक्तचाप"));
  assert.ok(text.includes("अधिक नाड़ी गति"));
  assert.ok(report.health.items.some((item) => item.category === "चरण 2 उच्च रक्तचाप"));
  assert.ok(text.includes("*G. उपयोगी लिंक और संपर्क*"));
  assert.ok(text.includes("संपर्क: 9013103676"));
  assert.ok(text.includes("प्रकाशन हेतु सहमति: https://forms.gle/kGXPdY6MzAgx367d9"));
  assert.equal(report.advice.length, 3);
  for (const item of report.advice) {
    assert.ok(item.advice.includes(QUESTION_GUIDANCE[item.index].improve.quickAction.hi));
    assert.ok(text.includes(item.advice));
    assert.ok(text.includes(item.title));
  }
  assert.match(report.positiveMessage, /आप अच्छा कर रहे हैं/);
  assert.ok(text.includes(report.positiveMessage));
  assert.ok(text.includes(report.nextStepsMessage));
  console.log("✓ Hindi report uses localized basic advice and acknowledgement");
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
