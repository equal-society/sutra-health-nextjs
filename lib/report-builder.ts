import {
  QUESTION_GUIDANCE,
  REPORT_LABELS,
  loc,
  type ReportLabels,
} from "./report-content";
import {
  MAX_LIFESTYLE_SCORE,
  calculateLifestyleScore,
  formatAssessmentDate,
  getBandLabel,
  getCategoryLabel,
  getGroupCategory,
  getLifestyleCategory,
  getScorePercentage,
  isHealthyAnswer,
  normalizeLifestyleAnswers,
  type BuildLifestyleReportInput,
  type HealthMeasurementsInput,
  type LifestyleCategory,
  type LifestyleReport,
  type ReportAdviceItem,
  type ReportCircleColor,
  type ReportCircleGroup,
  type ReportHealth,
  type ReportHealthItem,
  type ReportLanguage,
  type ReportOverall,
  type ReportResource,
  type ReportResources,
  type ScaleStatus,
  type YesNo,
} from "./lifestyle-report";

function localizeGender(gender: string | null | undefined, language: ReportLanguage): string | null {
  if (!gender) return null;
  if (language !== "hi") return gender;
  const map: Record<string, string> = {
    Female: "महिला",
    Male: "पुरुष",
    Other: "अन्य",
    "Prefer not to say": "बताना नहीं चाहते",
  };
  return map[gender] ?? gender;
}

/** Display titles that should not repeat the full assessment question text verbatim. */
const TITLE_OVERRIDES: Record<number, { en: string; hi: string }> = {
  6: { en: "Alcohol intake", hi: "शराब का सेवन" },
  16: { en: "Healthy weight for your height", hi: "लंबाई के अनुसार स्वस्थ वजन" },
};

function displayTitle(index: number, language: ReportLanguage): string {
  const guidance = QUESTION_GUIDANCE[index];
  if (!guidance) return "";
  return loc(TITLE_OVERRIDES[index] ?? guidance.shortTitle, language).trim();
}

const HEALTH_TEXT = {
  en: {
    bloodPressure: "Blood Pressure",
    heartRate: "Heart rate",
    weight: "Weight",
    height: "Height",
    bmi: "BMI",
    bloodSugar: "Blood sugar",
    existingConditions: "Existing health conditions",
    currentSymptoms: "Current symptoms",
    additionalNotes: "Additional notes",
    normal: "Normal",
    elevated: "Elevated",
    stage1: "Stage 1 Hypertension",
    stage2: "Stage 2 Hypertension",
    emergency: "Hypertensive Emergency",
    lowPulse: "Low pulse",
    highPulse: "High pulse",
    underweight: "Underweight",
    healthyWeight: "Healthy Weight",
    overweight: "Overweight",
    obesity: "Obesity",
  },
  hi: {
    bloodPressure: "रक्तचाप",
    heartRate: "हृदय गति",
    weight: "वज़न",
    height: "ऊँचाई",
    bmi: "BMI",
    bloodSugar: "रक्त शर्करा",
    existingConditions: "मौजूदा स्वास्थ्य समस्याएँ",
    currentSymptoms: "वर्तमान लक्षण",
    additionalNotes: "अतिरिक्त नोट्स",
    normal: "सामान्य",
    elevated: "बढ़ा हुआ",
    stage1: "चरण 1 उच्च रक्तचाप",
    stage2: "चरण 2 उच्च रक्तचाप",
    emergency: "उच्च रक्तचाप आपातकाल",
    lowPulse: "कम नाड़ी गति",
    highPulse: "अधिक नाड़ी गति",
    underweight: "कम वज़न",
    healthyWeight: "स्वस्थ वज़न",
    overweight: "अधिक वज़न",
    obesity: "मोटापा",
  },
} as const;

const RESOURCE_URLS = {
  yogaSequence:
    "https://www.lifequality.org.in/services/therapeutic-yoga/yoga-asana-protocol",
  appointments: "https://appointment-app-taupe-six.vercel.app/",
  website: "https://www.lifequality.org.in",
} as const;

const RESOURCE_TEXT = {
  en: {
    yogaSequence: "Yoga Sequence",
    appointments: "Get personalized advice, book Appointment at",
    contact: "Contact",
    website: "Website",
  },
  hi: {
    yogaSequence: "योग अनुक्रम",
    appointments: "व्यक्तिगत सलाह पाएँ, अपॉइंटमेंट बुक करें",
    contact: "संपर्क",
    website: "वेबसाइट",
  },
} as const;

/** Bottom-of-report links and contact details, localized for the report language. */
function buildResources(language: ReportLanguage): ReportResources {
  const copy = RESOURCE_TEXT[language];
  const items: ReportResource[] = [
    {
      key: "yogaSequence",
      label: copy.yogaSequence,
      value: RESOURCE_URLS.yogaSequence,
      href: RESOURCE_URLS.yogaSequence,
    },
    {
      key: "appointments",
      label: copy.appointments,
      value: RESOURCE_URLS.appointments,
      href: RESOURCE_URLS.appointments,
    },
    {
      key: "contact",
      label: copy.contact,
      value: "9013103676",
      href: "tel:+919013103676",
    },
    {
      key: "website",
      label: copy.website,
      value: RESOURCE_URLS.website,
      href: RESOURCE_URLS.website,
    },
  ];
  return { heading: REPORT_LABELS[language].resourcesHeading, items };
}

function finiteNumber(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function formatMetricNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
}

function cleanOptionalText(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function classifyBp(
  systolic: number,
  diastolic: number,
): { key: "normal" | "elevated" | "stage1" | "stage2" | "emergency"; tone: ScaleStatus } {
  if (systolic > 180 || diastolic > 120) return { key: "emergency", tone: "red" };
  if (systolic >= 140 || diastolic >= 90) return { key: "stage2", tone: "red" };
  if ((systolic >= 130 && systolic <= 139) || (diastolic >= 80 && diastolic <= 89)) {
    return { key: "stage1", tone: "yellow" };
  }
  if (systolic >= 120 && systolic <= 129 && diastolic < 80) {
    return { key: "elevated", tone: "yellow" };
  }
  return { key: "normal", tone: "green" };
}

function classifyPulse(
  value: number,
): { key: "lowPulse" | "normal" | "highPulse"; tone: ScaleStatus } {
  if (value < 60) return { key: "lowPulse", tone: "yellow" };
  if (value <= 100) return { key: "normal", tone: "green" };
  return { key: "highPulse", tone: "yellow" };
}

function classifyBmi(
  value: number,
): { key: "underweight" | "healthyWeight" | "overweight" | "obesity"; tone: ScaleStatus } {
  if (value < 18.5) return { key: "underweight", tone: "yellow" };
  if (value < 25) return { key: "healthyWeight", tone: "green" };
  if (value < 30) return { key: "overweight", tone: "yellow" };
  return { key: "obesity", tone: "red" };
}

/** Builds the recorded health assessment (vitals, BMI and medical history) rows. */
function buildHealth(
  health: HealthMeasurementsInput | null | undefined,
  language: ReportLanguage,
): ReportHealth {
  const items: ReportHealthItem[] = [];
  if (!health) return { items };
  const copy = HEALTH_TEXT[language];

  const systolic = finiteNumber(health.systolicBp);
  const diastolic = finiteNumber(health.diastolicBp);
  if (systolic !== null || diastolic !== null) {
    const value = `${systolic !== null ? formatMetricNumber(systolic) : "-"}/${
      diastolic !== null ? formatMetricNumber(diastolic) : "-"
    } mmHg`;
    if (systolic !== null && diastolic !== null) {
      const category = classifyBp(systolic, diastolic);
      items.push({
        key: "bloodPressure",
        label: copy.bloodPressure,
        value,
        category: copy[category.key],
        tone: category.tone,
      });
    } else {
      items.push({ key: "bloodPressure", label: copy.bloodPressure, value });
    }
  }

  const weight = finiteNumber(health.weightKg);
  if (weight !== null) {
    items.push({
      key: "weight",
      label: copy.weight,
      value: `${formatMetricNumber(weight)} kg`,
    });
  }

  const height = finiteNumber(health.heightCm);
  if (height !== null) {
    items.push({
      key: "height",
      label: copy.height,
      value: `${formatMetricNumber(height)} cm`,
    });
  }

  let bmi = finiteNumber(health.bmi);
  if (bmi === null && weight !== null && height !== null && height > 0) {
    bmi = Math.round((weight / (height / 100) ** 2) * 100) / 100;
  }
  if (bmi !== null) {
    const category = classifyBmi(bmi);
    items.push({
      key: "bmi",
      label: copy.bmi,
      value: bmi.toFixed(2),
      category: copy[category.key],
      tone: category.tone,
    });
  }

  const heartRate = finiteNumber(health.heartRate);
  if (heartRate !== null) {
    const category = classifyPulse(heartRate);
    items.push({
      key: "heartRate",
      label: copy.heartRate,
      value: `${formatMetricNumber(heartRate)} BPM`,
      category: copy[category.key],
      tone: category.tone,
    });
  }

  const bloodSugar = cleanOptionalText(health.bloodSugar);
  if (bloodSugar) {
    items.push({ key: "bloodSugar", label: copy.bloodSugar, value: bloodSugar });
  }

  const existingConditions = cleanOptionalText(health.existingHealthConditions);
  if (existingConditions) {
    items.push({
      key: "existingConditions",
      label: copy.existingConditions,
      value: existingConditions,
      wide: true,
    });
  }

  const currentSymptoms = cleanOptionalText(health.currentSymptoms);
  if (currentSymptoms) {
    items.push({
      key: "currentSymptoms",
      label: copy.currentSymptoms,
      value: currentSymptoms,
      wide: true,
    });
  }

  const additionalNotes = cleanOptionalText(health.additionalNotes);
  if (additionalNotes) {
    items.push({
      key: "additionalNotes",
      label: copy.additionalNotes,
      value: additionalNotes,
      wide: true,
    });
  }

  return { items };
}

function buildOverall(
  score: number,
  healthyCount: number,
  improvementCount: number,
  labels: ReportLabels,
): ReportOverall {
  const category: LifestyleCategory = getLifestyleCategory(score);
  const percentage = getScorePercentage(score);
  const status: ScaleStatus =
    category === "POOR" ? "red" : category === "AVERAGE" ? "yellow" : "green";
  return {
    score,
    maxScore: MAX_LIFESTYLE_SCORE,
    percentage,
    category,
    categoryLabel: getCategoryLabel(category, labels),
    status,
    healthyCount,
    improvementCount,
  };
}

/** Builds Section C items dynamically: unhealthy answers only, in assessment order. */
function buildAdviceItems(
  answers: Array<YesNo | null>,
  language: ReportLanguage,
): ReportAdviceItem[] {
  const items: ReportAdviceItem[] = [];
  for (let index = 0; index < MAX_LIFESTYLE_SCORE; index += 1) {
    const answer = answers[index];
    if (answer === null || answer === undefined) continue;
    if (isHealthyAnswer(index, answer)) continue;
    const title = displayTitle(index, language);
    if (!title) continue;
    items.push({ index, title });
  }
  return items;
}

const CIRCLE_GROUPS: Array<{
  key: ReportCircleGroup["key"];
  color: ReportCircleColor;
  start: number;
  end: number;
  headingKey: "avoidHeading" | "consumeHeading" | "followHeading";
}> = [
  {
    key: "avoid",
    color: "red",
    start: 0,
    end: 7,
    headingKey: "avoidHeading",
  },
  {
    key: "consume",
    color: "green",
    start: 7,
    end: 14,
    headingKey: "consumeHeading",
  },
  {
    key: "follow",
    color: "yellow",
    start: 14,
    end: 21,
    headingKey: "followHeading",
  },
];

/**
 * Splits the 21 questions into the three 7-point colored-sphere groups used by
 * the sample assessment report: red = Avoid, green = Consume more of, yellow
 * = Follow these healthy practices. Only unhealthy answers are listed.
 */
function buildCircleGroups(
  answers: Array<YesNo | null>,
  advice: ReportAdviceItem[],
  labels: ReportLabels,
): ReportCircleGroup[] {
  return CIRCLE_GROUPS.map((definition) => {
    let answeredCount = 0;
    let healthyCount = 0;
    let unhealthyCount = 0;

    for (let index = definition.start; index < definition.end; index += 1) {
      const answer = answers[index];
      if (answer === null || answer === undefined) continue;
      answeredCount += 1;
      if (isHealthyAnswer(index, answer)) healthyCount += 1;
      else unhealthyCount += 1;
    }

    const items = advice.filter(
      (item) => item.index >= definition.start && item.index < definition.end,
    );
    const band = getGroupCategory(healthyCount);

    return {
      key: definition.key,
      color: definition.color,
      adviceHeading: labels[definition.headingKey],
      score: healthyCount,
      maxScore: 7,
      band,
      bandLabel: getBandLabel(band, labels),
      answeredCount,
      healthyCount,
      unhealthyCount,
      items,
    };
  });
}

export function buildLifestyleReport(input: BuildLifestyleReportInput): LifestyleReport {
  const { answers, language, patient, health } = input;
  const labels = REPORT_LABELS[language];
  const normalized = normalizeLifestyleAnswers(answers);

  let healthyCount = 0;
  let improvementCount = 0;
  for (let index = 0; index < MAX_LIFESTYLE_SCORE; index += 1) {
    const answer = normalized[index];
    if (answer === null) continue;
    if (isHealthyAnswer(index, answer)) healthyCount += 1;
    else improvementCount += 1;
  }

  const score = calculateLifestyleScore(normalized);
  const overall = buildOverall(score, healthyCount, improvementCount, labels);
  const advice = buildAdviceItems(normalized, language);
  const circleGroups = buildCircleGroups(normalized, advice, labels);

  return {
    language,
    title: labels.reportTitle,
    labels,
    patient: {
      name: patient.name,
      age: patient.age ?? null,
      gender: localizeGender(patient.gender, language),
      patientCode: patient.patientCode,
      assessmentId: patient.assessmentId,
      assessmentDate: patient.assessmentDate,
      assessmentDateLabel: formatAssessmentDate(patient.assessmentDate, language),
    },
    health: buildHealth(health, language),
    overall,
    circleGroups,
    disclaimer: labels.disclaimer,
    resources: buildResources(language),
  };
}
