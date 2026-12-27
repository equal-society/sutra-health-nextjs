/**
 * Executable validation for the 21-point lifestyle report engine.
 *
 * Run: node scripts/sync-backend-report.mjs && node scripts/verify-lifestyle-report.mjs
 * (or `npm run verify-report`, which does both).
 *
 * Checks the exact sample report format, three response profiles (mostly
 * healthy, mixed, mostly unhealthy), all-healthy and all-unhealthy edge cases,
 * the sample 10/21 POOR score, missing-answer safety, English and Hindi output,
 * the red / green / yellow sphere groups with score bands, the reduced link
 * list, stored-answer round-trips and WhatsApp chunking. The report must not
 * contain any extra sections, advice sentences, acknowledgements or footers.
 */
import assert from "node:assert/strict";
import { buildLifestyleReport } from "../backend/src/report/report-builder.js";
import { buildLifestyleReportText } from "../backend/src/report/report-text.js";
import {
  answersToStoredPoints,
  calculateLifestyleScore,
  getGroupCategory,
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

const GROUP_RANGES = [
  { key: "avoid", color: "red", start: 0, end: 7, heading: "Avoid" },
  { key: "consume", color: "green", start: 7, end: 14, heading: "Consume more of" },
  {
    key: "follow",
    color: "yellow",
    start: 14,
    end: 21,
    heading: "Follow these healthy practices",
  },
];

const BAND_LABELS = { POOR: "Poor", AVERAGE: "Average", GOOD: "Good" };
const CIRCLE_SYMBOLS = { red: "🔴", green: "🟢", yellow: "🟡" };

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

function assertNoExtraReportFields(report, profileName) {
  for (const field of [
    "subtitle",
    "summary",
    "advice",
    "adviceIntro",
    "positiveMessage",
    "nextStepsMessage",
  ]) {
    assert.equal(field in report, false, `${profileName}: report must not include extra field ${field}`);
  }
  for (const group of report.circleGroups) {
    assert.equal("acknowledgement" in group, false, `${profileName}: no acknowledgement field`);
    for (const item of group.items) {
      assert.equal("advice" in item, false, `${profileName}: no advice text field on items`);
      assert.deepEqual(
        Object.keys(item).sort(),
        ["index", "title"],
        `${profileName}: item only stores index and title`,
      );
    }
  }
}

function assertCircleGroups(report, unhealthyIndices, profileName) {
  const unhealthySet = new Set(unhealthyIndices);
  assert.equal(report.circleGroups.length, 3, `${profileName}: three sphere groups`);
  report.circleGroups.forEach((group, groupIndex) => {
    const range = GROUP_RANGES[groupIndex];
    const groupIndices = Array.from(
      { length: range.end - range.start },
      (_, offset) => range.start + offset,
    );
    const expectedUnhealthy = groupIndices.filter((index) => unhealthySet.has(index));
    const expectedHealthy = groupIndices.length - expectedUnhealthy.length;
    const expectedBand = getGroupCategory(expectedHealthy);

    assert.equal(group.key, range.key, `${profileName}: group key ${range.key}`);
    assert.equal(group.color, range.color, `${profileName}: group color ${range.color}`);
    assert.equal("sphereLabel" in group, false, `${profileName}: no written sphere color name`);
    assert.equal(group.adviceHeading, range.heading, `${profileName}: group heading`);
    assert.equal(group.maxScore, 7, `${profileName}: group max score`);
    assert.equal(group.score, expectedHealthy, `${profileName}: group score ${range.key}`);
    assert.equal(group.band, expectedBand, `${profileName}: group band ${range.key}`);
    assert.equal(
      group.bandLabel,
      BAND_LABELS[expectedBand],
      `${profileName}: group band label ${range.key}`,
    );
    assert.equal(group.healthyCount, expectedHealthy, `${profileName}: healthy count ${range.key}`);
    assert.equal(
      group.unhealthyCount,
      expectedUnhealthy.length,
      `${profileName}: unhealthy count ${range.key}`,
    );
    assert.deepEqual(
      group.items.map((item) => item.index),
      expectedUnhealthy,
      `${profileName}: items exactly match unhealthy answers in ${range.key}`,
    );
    assert.equal(group.items.length, expectedUnhealthy.length);
  });
  assert.equal(
    report.circleGroups.reduce((total, group) => total + group.score, 0),
    report.overall.score,
    `${profileName}: group scores add up to overall score`,
  );
}

// Category thresholds align with the sample report: 10/21 (48%) is POOR.
assert.equal(getLifestyleCategory(0), "POOR");
assert.equal(getLifestyleCategory(10), "POOR");
assert.equal(getLifestyleCategory(11), "AVERAGE");
assert.equal(getLifestyleCategory(13), "AVERAGE");
assert.equal(getLifestyleCategory(15), "AVERAGE");
assert.equal(getLifestyleCategory(16), "GOOD");
assert.equal(getLifestyleCategory(21), "GOOD");

// Sphere group bands out of 7: 3 is Poor, 4 is Average, 7 is Good.
assert.equal(getGroupCategory(0), "POOR");
assert.equal(getGroupCategory(3), "POOR");
assert.equal(getGroupCategory(4), "AVERAGE");
assert.equal(getGroupCategory(5), "AVERAGE");
assert.equal(getGroupCategory(6), "GOOD");
assert.equal(getGroupCategory(7), "GOOD");

const profiles = [
  {
    name: "mostly healthy",
    unhealthyIndices: [0, 20],
    expectedScore: 19,
    expectedCategory: "GOOD",
    expectedCircle: "🟢",
  },
  {
    name: "mixed",
    unhealthyIndices: [0, 1, 4, 8, 11, 14, 17, 18],
    expectedScore: 13,
    expectedCategory: "AVERAGE",
    expectedCircle: "🟡",
  },
  {
    name: "mostly unhealthy",
    unhealthyIndices: [
      0, 1, 2, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 16, 17, 18, 19, 20,
    ],
    expectedScore: 3,
    expectedCategory: "POOR",
    expectedCircle: "🔴",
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

  assert.equal(report.title, "PERSONALIZED HEALTH & LIFESTYLE ASSESSMENT REPORT");
  assert.equal(report.overall.score, profile.expectedScore, `${profile.name}: score`);
  assert.equal(report.overall.category, profile.expectedCategory, `${profile.name}: band`);
  assert.equal(
    "sphereLabel" in report.overall,
    false,
    `${profile.name}: no written sphere name on overall score`,
  );
  assert.equal(
    CIRCLE_SYMBOLS[report.overall.status],
    profile.expectedCircle,
    `${profile.name}: overall colored circle`,
  );
  assert.equal(report.overall.healthyCount, healthyIndices.length, `${profile.name}: healthy count`);
  assert.equal(
    report.overall.improvementCount,
    profile.unhealthyIndices.length,
    `${profile.name}: improvement count`,
  );
  assert.equal(report.overall.healthyCount + report.overall.improvementCount, 21);
  assert.equal(report.overall.maxScore, 21);
  assert.equal(report.overall.percentage, Math.round((profile.expectedScore / 21) * 100));
  assertNoExtraReportFields(report, profile.name);
  assertCircleGroups(report, profile.unhealthyIndices, profile.name);

  // Recorded health assessment (vitals, BMI and medical history) is included.
  assert.ok(reportText.includes("*B. Vitals*"));
  const healthByKey = new Map(report.health.items.map((item) => [item.key, item]));
  assert.equal(healthByKey.get("bloodPressure")?.label, "Blood Pressure");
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
  assert.deepEqual(
    report.health.items.slice(0, 4).map((item) => item.key),
    ["bloodPressure", "weight", "height", "bmi"],
    `${profile.name}: BP, weight, height and BMI come first in Vitals`,
  );
  for (const item of report.health.items) {
    const expectedLine = `- ${item.label}: ${item.value}${item.category ? ` (${item.category})` : ""}`;
    assert.ok(reportText.includes(expectedLine), `${profile.name}: health line in text (${item.key})`);
  }

  // Follow-up yoga link and Appointment & Contact Details only.
  const expectedResources = [
    {
      key: "yogaSequence",
      label: "Yoga Sequence",
      value: "https://www.lifequality.org.in/services/therapeutic-yoga/yoga-asana-protocol",
    },
    {
      key: "appointments",
      label: "Get personalized advice, book Appointment at",
      value: "https://appointment-app-taupe-six.vercel.app/",
    },
    { key: "contact", label: "Contact", value: "9013103676" },
    { key: "website", label: "Website", value: "https://www.lifequality.org.in" },
  ];
  assert.equal(report.resources.items.length, 4, `${profile.name}: four links only`);
  assert.equal(report.resources.heading, "Appointment & Contact Details");
  report.resources.items.forEach((item, index) => {
    const expected = expectedResources[index];
    assert.equal(item.key, expected.key);
    assert.equal(item.label, expected.label);
    assert.equal(item.value, expected.value);
    assert.equal(item.href, expected.key === "contact" ? "tel:+919013103676" : expected.value);
  });
  assert.ok(reportText.includes("*Follow-up Yoga Sequence*"));
  assert.ok(reportText.includes(expectedResources[0].value));
  assert.ok(reportText.includes("*Appointment & Contact Details*"));
  for (const item of expectedResources.slice(1)) {
    assert.ok(reportText.includes(`- ${item.label}: ${item.value}`));
  }
  for (const removed of [
    "youtube.com",
    "instagram.com",
    "forms.gle",
    "YouTube",
    "Instagram",
    "Consent for Publication",
  ]) {
    assert.equal(reportText.includes(removed), false, `${profile.name}: removed extra link ${removed}`);
  }

  // Plain.text format matches the sample report formatting.
  assert.ok(reportText.includes("*PERSONALIZED HEALTH & LIFESTYLE ASSESSMENT REPORT*"));
  assert.ok(reportText.includes("*A. Patient Information*"));
  assert.ok(reportText.includes(`- Patient Name: ${patient.name}`));
  assert.ok(reportText.includes(`- Age: ${patient.age}`));
  assert.ok(reportText.includes(`- Gender: ${patient.gender}`));
  assert.ok(reportText.includes("- Patient ID: HLT-123456"));
  assert.ok(
    reportText.includes(
      `- Overall Score: ${report.overall.score} out of 21 (${report.overall.percentage}%) — ${report.overall.categoryLabel} (${CIRCLE_SYMBOLS[report.overall.status]})`,
    ),
  );
  assert.ok(reportText.includes("*C. Lifestyle Assessment Summary*"));
  assert.ok(reportText.includes("*🔴 Avoid items*"));
  assert.ok(reportText.includes("- Advice: Avoid"));
  for (const group of report.circleGroups) {
    if (group.key === "avoid") {
      assert.ok(
        reportText.includes(
          `- Score: ${group.score}/${group.maxScore} (${group.bandLabel})`,
        ),
      );
      for (const item of group.items) {
        assert.ok(reportText.includes(`  - ${item.title}`), `${profile.name}: red item nested`);
      }
    } else {
      assert.ok(
        reportText.includes(
          `*${CIRCLE_SYMBOLS[group.color]} Score: ${group.score}/${group.maxScore} (${group.bandLabel})*`,
        ),
        `${profile.name}: ${group.key} heading in text`,
      );
      assert.ok(
        reportText.includes(`Advice: ${group.adviceHeading}:`),
        `${profile.name}: ${group.key} advice heading in text`,
      );
      for (const item of group.items) {
        assert.ok(reportText.includes(`- ${item.title}`), `${profile.name}: item list in text`);
      }
    }
  }
  assert.ok(reportText.includes(report.disclaimer));
  assert.ok(reportText.includes("*Important Note & Disclaimer*"));
  assert.equal(
    /red sphere|green sphere|yellow sphere/i.test(reportText),
    false,
    `${profile.name}: report must not spell out sphere color names`,
  );
  for (const extra of [
    "You are doing good",
    "Generated by Sutra Health",
    "21-Point Lifestyle Assessment",
    "Prepared by Sutra Health",
    "Assessment ID",
    "Advice for",
    "You already follow",
    "Start with this small step",
    "Basic step to try",
    "Small improvement to try",
    "Follow the basic advice",
  ]) {
    assert.equal(reportText.includes(extra), false, `${profile.name}: extra text not allowed: ${extra}`);
  }
  assert.equal(/^=+$/m.test(reportText), false, `${profile.name}: no separator lines`);

  // Items only exist for unhealthy answers, in assessment order, as titles only.
  const allItems = report.circleGroups.flatMap((group) => group.items);
  assert.deepEqual(
    allItems.map((item) => item.index),
    [...profile.unhealthyIndices].sort((a, b) => a - b),
    `${profile.name}: items exactly match unhealthy answers`,
  );
  for (const item of allItems) {
    assert.ok(unhealthySet.has(item.index), `${profile.name}: healthy answer must not get an item`);
    assert.ok(item.title.trim().length > 0);
    assert.ok(reportText.includes(item.title), `${profile.name}: item title in text`);
  }
  for (const index of healthyIndices) {
    const guidance = QUESTION_GUIDANCE[index];
    assert.ok(
      !reportText.includes(guidance.improve.quickAction.en),
      `${profile.name}: advice copy leaked for healthy Q${index}`,
    );
  }
  for (let index = 0; index < 21; index += 1) {
    const guidance = QUESTION_GUIDANCE[index];
    assert.ok(
      !reportText.includes(guidance.improve.quickAction.en),
      `${profile.name}: no advice sentences in text (Q${index})`,
    );
    assert.ok(
      !reportText.includes(guidance.improve.advice.en),
      `${profile.name}: no long advice in text (Q${index})`,
    );
  }

  // No original question text, answer labels or response-restating text.
  const reportLines = reportText.split("\n").map((line) => line.trim());
  const lineSet = new Set(reportLines);
  for (const question of LIFESTYLE_QUESTIONS) {
    assert.equal(lineSet.has(question.en), false, `${profile.name}: question text leaked as its own line`);
    assert.equal(lineSet.has(question.hi), false, `${profile.name}: Hindi question leaked as its own line`);
  }
  for (const item of allItems) {
    assert.ok(
      !LIFESTYLE_QUESTIONS.some((question) => question.en === item.title || question.hi === item.title),
      `${profile.name}: item title repeats question text`,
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
    `✓ ${profile.name}: score ${report.overall.score}/21 (${report.overall.category} ${CIRCLE_SYMBOLS[report.overall.status]}), ` +
      `groups ${report.circleGroups.map((group) => `${group.color}:${group.score}/7 ${group.bandLabel}`).join(", ")}, ` +
      `${allItems.length} listed item(s), ${reportText.length} chars`,
  );
}

// Different response profiles must produce materially different reports.
const texts = [...builtReports.values()].map((entry) => entry.reportText);
assert.equal(new Set(texts).size, 3, "reports must differ across response profiles");

// Exact sample profile: every line matches the requested report format.
{
  const samplePatient = {
    name: "ANURAG KUMAR",
    age: 20,
    gender: "Male",
    patientCode: "HLT-930319",
    assessmentId: "sample-assessment-id",
    assessmentDate: "2026-12-26T11:37:00.000Z",
  };
  const unhealthyIndices = [0, 2, 3, 5, 8, 10, 12, 14, 16, 18, 20];
  const report = buildLifestyleReport({
    answers: answersWithUnhealthy(unhealthyIndices),
    language: "en",
    patient: samplePatient,
    health: { systolicBp: 120, diastolicBp: 52, weightKg: 45, heightCm: 125 },
  });
  assert.equal(report.overall.score, 10);
  assert.equal(report.overall.percentage, 48);
  assert.equal(report.overall.category, "POOR");
  assert.equal(report.overall.status, "red");
  assert.deepEqual(report.circleGroups.map((group) => group.score), [3, 4, 3]);
  assert.deepEqual(
    report.circleGroups.map((group) => group.bandLabel),
    ["Poor", "Average", "Poor"],
  );
  const expectedText = `*PERSONALIZED HEALTH & LIFESTYLE ASSESSMENT REPORT*

*A. Patient Information*
- Patient Name: ANURAG KUMAR
- Age: 20
- Gender: Male
- Assessment Date: 26 Dec 2026, 05:07 pm
- Patient ID: HLT-930319
- Overall Score: 10 out of 21 (48%) — POOR (🔴)

*B. Vitals*
- Blood Pressure: 120/52 mmHg (Elevated)
- Weight: 45 kg
- Height: 125 cm
- BMI: 28.80 (Overweight)

*C. Lifestyle Assessment Summary*

*🔴 Avoid items*
- Score: 3/7 (Poor)
- Advice: Avoid
  - Deep-fried foods
  - Sweets & confectionery
  - Carbonated drinks
  - Red meat

*🟢 Score: 4/7 (Average)*
Advice: Consume more of:
- Fruits
- Pulses & legumes
- Oils & fats

*🟡 Score: 3/7 (Poor)*
Advice: Follow these healthy practices:
- Physical activity & exercise
- Healthy weight for your height
- Stress management & sleep
- Regular meal timings

*Follow-up Yoga Sequence*
https://www.lifequality.org.in/services/therapeutic-yoga/yoga-asana-protocol

*Appointment & Contact Details*
- Get personalized advice, book Appointment at: https://appointment-app-taupe-six.vercel.app/
- Contact: 9013103676
- Website: https://www.lifequality.org.in

*Important Note & Disclaimer*
This report is a lifestyle assessment prepared for education and self-reflection. It is not a medical diagnosis, and it does not replace advice from a qualified healthcare professional. If you have a health condition, are pregnant, take medicines, or have persistent symptoms, consult a qualified healthcare professional before changing your diet, exercise or lifestyle routine.`;
  assert.equal(buildLifestyleReportText(report), expectedText, "sample report text matches format exactly");
  console.log("✓ sample 10/21 (48%) report matches the requested format line for line");
}

// All-healthy profile: 7/7 (Good) in every sphere, no listed items, no extra text.
{
  const report = buildLifestyleReport({ answers: healthyAnswers(), language: "en", patient });
  const text = buildLifestyleReportText(report);
  assert.equal(report.overall.score, 21);
  assert.equal(report.overall.category, "GOOD");
  assert.equal(report.overall.status, "green");
  assert.deepEqual(report.circleGroups.map((group) => group.score), [7, 7, 7]);
  assert.deepEqual(report.circleGroups.map((group) => group.bandLabel), ["Good", "Good", "Good"]);
  assert.ok(text.includes("*🔴 Avoid items*"));
  assert.ok(text.includes("- Score: 7/7 (Good)"));
  assert.ok(text.includes("*🟢 Score: 7/7 (Good)*"));
  assert.ok(text.includes("*🟡 Score: 7/7 (Good)*"));
  assert.ok(text.includes("— GOOD (🟢)"));
  for (const group of report.circleGroups) {
    assert.equal(group.items.length, 0);
  }
  assert.ok(!/You are doing good/.test(text));
  for (let index = 0; index < 21; index += 1) {
    assert.ok(!text.includes(QUESTION_GUIDANCE[index].improve.advice.en));
    assert.ok(!text.includes(QUESTION_GUIDANCE[index].improve.quickAction.en));
  }
  console.log("✓ all-healthy profile: 7/7 (Good) in every sphere, no items, no extra text");
}

// All-unhealthy profile: all 21 items listed, 0/7 (Poor) in every sphere.
{
  const allUnhealthy = answersWithUnhealthy(Array.from({ length: 21 }, (_, index) => index));
  const report = buildLifestyleReport({ answers: allUnhealthy, language: "en", patient });
  const text = buildLifestyleReportText(report);
  assert.equal(report.overall.score, 0);
  assert.equal(report.overall.category, "POOR");
  assert.equal(report.overall.status, "red");
  assert.deepEqual(report.circleGroups.map((group) => group.score), [0, 0, 0]);
  assert.deepEqual(report.circleGroups.map((group) => group.bandLabel), ["Poor", "Poor", "Poor"]);
  assert.ok(text.includes("— POOR (🔴)"));
  assert.equal(report.circleGroups.reduce((total, group) => total + group.items.length, 0), 21);
  for (const group of report.circleGroups) {
    assert.equal(group.items.length, 7);
    for (const item of group.items) {
      assert.ok(text.includes(item.title));
    }
  }
  assert.ok(!/You are doing good/.test(text));
  console.log("✓ all-unhealthy profile: 21 listed items, 0/7 (Poor) in every sphere");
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
  assert.deepEqual(report.circleGroups.flatMap((group) => group.items.map((item) => item.index)), [0]);
  assert.deepEqual(report.circleGroups.map((group) => group.score), [4, 3, 0]);
  assert.deepEqual(report.circleGroups.map((group) => group.answeredCount), [5, 3, 0]);
  assert.deepEqual(report.circleGroups.map((group) => group.bandLabel), ["Average", "Poor", "Poor"]);
  assert.equal(report.circleGroups[2].items.length, 0);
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

// Hindi output uses localized section headings, sphere groups and band labels.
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
  assert.ok(text.includes("*व्यक्तिगत स्वास्थ्य और जीवनशैली मूल्यांकन रिपोर्ट*"));
  assert.ok(text.includes("*A. रोगी की जानकारी*"));
  assert.ok(text.includes("- कुल स्कोर: 21 में से 18 (86%) — GOOD (🟢)"));
  assert.ok(text.includes("*B. मुख्य स्वास्थ्य माप*"));
  assert.ok(text.includes("रक्तचाप"));
  assert.ok(text.includes("चरण 2 उच्च रक्तचाप"));
  assert.ok(text.includes("अधिक नाड़ी गति"));
  assert.ok(report.health.items.some((item) => item.category === "चरण 2 उच्च रक्तचाप"));
  assert.ok(text.includes("*C. जीवनशैली मूल्यांकन सारांश*"));
  assert.ok(text.includes("*🔴 परहेज़ करने योग्य चीज़ें*"));
  assert.ok(text.includes("- सलाह: परहेज़ करें"));
  assert.ok(text.includes("*🟢 स्कोर: 6/7 (अच्छा)*"));
  assert.ok(text.includes("सलाह: अधिक सेवन करें:"));
  assert.ok(text.includes("*🟡 स्कोर: 6/7 (अच्छा)*"));
  assert.ok(text.includes("सलाह: इन स्वस्थ आदतों का पालन करें:"));
  assert.equal(/लाल वृत्त|हरा वृत्त|पीला वृत्त/.test(text), false);
  assert.equal(text.split("6/7 (अच्छा)").length - 1, 3);
  assert.ok(text.includes("*फॉलो-अप योग अनुक्रम*"));
  assert.ok(text.includes("*अपॉइंटमेंट और संपर्क विवरण*"));
  assert.ok(text.includes("- संपर्क: 9013103676"));
  assert.ok(text.includes("- वेबसाइट: https://www.lifequality.org.in"));
  assert.ok(
    text.includes(
      "- व्यक्तिगत सलाह पाएँ, अपॉइंटमेंट बुक करें: https://appointment-app-taupe-six.vercel.app/",
    ),
  );
  assert.equal(text.includes("forms.gle"), false);
  assert.ok(report.circleGroups.every((group) => group.items.length === 1));
  for (const group of report.circleGroups) {
    assert.ok(text.includes(group.items[0].title));
  }
  assert.ok(!text.includes("आप अच्छा कर रहे हैं"));
  assert.ok(!text.includes("आप पहले से ही"));
  console.log("✓ Hindi report uses localized sphere groups, band labels and links");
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
