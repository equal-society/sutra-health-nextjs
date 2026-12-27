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
  getCategoryLabel,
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
  type ReportSummary,
  type ScaleStatus,
  type YesNo,
} from "./lifestyle-report";

function tr(language: ReportLanguage, en: string, hi: string): string {
  return language === "hi" ? hi : en;
}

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

function normalizeKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\s\u00a0]+/g, " ")
    .replace(/[.।!]+$/u, "")
    .trim();
}

/** Display titles that should not repeat the full assessment question text verbatim. */
const TITLE_OVERRIDES: Record<number, { en: string; hi: string }> = {
  6: { en: "Alcohol intake", hi: "शराब का सेवन" },
  16: { en: "Healthy weight for your height", hi: "लंबाई के अनुसार स्वस्थ वजन" },
};

/** Related habits whose advice is linked when both answers are unhealthy. */
const RELATED_UNHEALTHY: Record<number, number[]> = {
  0: [12],
  12: [0],
  2: [13],
  13: [2],
  6: [19],
  19: [6],
  14: [16],
  16: [14],
  18: [20],
  20: [18],
};

function displayTitle(index: number, language: ReportLanguage): string {
  const guidance = QUESTION_GUIDANCE[index];
  if (!guidance) return "";
  return loc(TITLE_OVERRIDES[index] ?? guidance.shortTitle, language).trim();
}

/** Dynamic lead-in based on the patient's overall score band. */
function adviceLeadIn(category: LifestyleCategory, language: ReportLanguage): string {
  if (language === "hi") {
    if (category === "POOR") return "इस छोटे कदम से शुरुआत करें: ";
    if (category === "AVERAGE") return "आज़माने योग्य बुनियादी कदम: ";
    return "सुधार के लिए छोटा कदम: ";
  }
  if (category === "POOR") return "Start with this small step: ";
  if (category === "AVERAGE") return "Basic step to try: ";
  return "Small improvement to try: ";
}

/** Dynamic note when another related unhealthy habit is also present. */
function relatedAdviceNote(
  index: number,
  unhealthySet: Set<number>,
  language: ReportLanguage,
): string {
  const related = (RELATED_UNHEALTHY[index] ?? []).filter((relatedIndex) =>
    unhealthySet.has(relatedIndex),
  );
  if (related.length === 0) return "";
  const relatedTitles = related
    .map((relatedIndex) => displayTitle(relatedIndex, language))
    .filter(Boolean);
  if (relatedTitles.length === 0) return "";
  if (language === "hi") {
    return ` आपने ${relatedTitles.join(" और ")} की भी जानकारी दी है; इन्हें साथ सुधारने से मदद मिलेगी।`;
  }
  return ` You also reported ${relatedTitles.join(" and ")}; improving these together will help.`;
}

const HEALTH_TEXT = {
  en: {
    bloodPressure: "Blood pressure",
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
  youtube: "https://www.youtube.com/@sutra-health",
  instagram: "https://www.instagram.com/sutrahealth/",
  appointments: "https://appointment-app-taupe-six.vercel.app/",
  website: "https://www.lifequality.org.in",
  consent: "https://forms.gle/kGXPdY6MzAgx367d9",
} as const;

const RESOURCE_TEXT = {
  en: {
    yogaSequence: "Yoga Sequence",
    youtube: "YouTube Channel",
    instagram: "Instagram",
    appointments: "Appointments",
    contact: "Contact",
    website: "Website",
    consent: "Consent for Publication",
  },
  hi: {
    yogaSequence: "योग अनुक्रम",
    youtube: "यूट्यूब चैनल",
    instagram: "इंस्टाग्राम",
    appointments: "अपॉइंटमेंट",
    contact: "संपर्क",
    website: "वेबसाइट",
    consent: "प्रकाशन हेतु सहमति",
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
      key: "youtube",
      label: copy.youtube,
      value: RESOURCE_URLS.youtube,
      href: RESOURCE_URLS.youtube,
    },
    {
      key: "instagram",
      label: copy.instagram,
      value: RESOURCE_URLS.instagram,
      href: RESOURCE_URLS.instagram,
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
    {
      key: "consent",
      label: copy.consent,
      value: RESOURCE_URLS.consent,
      href: RESOURCE_URLS.consent,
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
  language: ReportLanguage,
  labels: ReportLabels,
): ReportOverall {
  const category: LifestyleCategory = getLifestyleCategory(score);
  const percentage = getScorePercentage(score);
  const status = category === "POOR" ? "red" : category === "AVERAGE" ? "yellow" : "green";
  const categoryLabel = getCategoryLabel(category, labels);

  const explanation =
    category === "POOR"
      ? tr(
          language,
          "Your lifestyle score is low and several everyday habits need attention. Follow the basic advice below and change one or two small habits at a time.",
          "आपका जीवनशैली स्कोर कम है और कई दैनिक आदतों पर ध्यान देने की ज़रूरत है। नीचे दी गई बुनियादी सलाह अपनाएँ और एक बार में एक-दो छोटी आदतें बदलें।",
        )
      : category === "AVERAGE"
        ? tr(
            language,
            "You already follow some healthy habits and have clear areas to improve. Follow the basic advice below.",
            "आप पहले से कुछ स्वस्थ आदतें अपना रहे हैं और सुधार के क्षेत्र स्पष्ट हैं। नीचे दी गई बुनियादी सलाह अपनाएँ।",
          )
        : tr(
            language,
            "You are doing good. You follow many healthy habits and your lifestyle score is in the good range.",
            "आप अच्छा कर रहे हैं। आप कई स्वस्थ आदतें अपनाते हैं और आपका जीवनशैली स्कोर अच्छी श्रेणी में है।",
          );

  return {
    score,
    maxScore: MAX_LIFESTYLE_SCORE,
    percentage,
    category,
    categoryLabel,
    status,
    title: tr(
      language,
      `Your lifestyle score is ${score}/${MAX_LIFESTYLE_SCORE} (${percentage}%) — ${categoryLabel}`,
      `आपका जीवनशैली स्कोर ${MAX_LIFESTYLE_SCORE} में से ${score} है (${percentage}%) — ${categoryLabel}`,
    ),
    explanation,
    healthyCount,
    improvementCount,
  };
}

/**
 * Builds short basic advice dynamically from the patient's full answer set:
 * only unhealthy answers get advice, and each advice line adapts to the score
 * band plus any related unhealthy habits found elsewhere in the assessment.
 */
function buildAdvice(
  answers: Array<number | null>,
  language: ReportLanguage,
  category: LifestyleCategory,
): ReportAdviceItem[] {
  const items: ReportAdviceItem[] = [];
  const seenAdvice = new Set<string>();
  const unhealthySet = new Set<number>();
  for (let index = 0; index < MAX_LIFESTYLE_SCORE; index += 1) {
    const answer = answers[index];
    if (answer === null || answer === undefined) continue;
    if (!isHealthyAnswer(index, answer as 0 | 1)) unhealthySet.add(index);
  }

  for (let index = 0; index < MAX_LIFESTYLE_SCORE; index += 1) {
    if (!unhealthySet.has(index)) continue;

    const guidance = QUESTION_GUIDANCE[index];
    if (!guidance) continue;
    const title = displayTitle(index, language);
    const baseAction = loc(guidance.improve.quickAction, language).trim();
    if (!title || !baseAction) continue;

    const advice = [
      `${adviceLeadIn(category, language)}${baseAction}`,
      relatedAdviceNote(index, unhealthySet, language).trim(),
    ]
      .filter(Boolean)
      .join(" ");

    const adviceKey = normalizeKey(advice);
    if (seenAdvice.has(adviceKey)) continue;
    seenAdvice.add(adviceKey);
    items.push({ index, title, advice });
  }

  return items;
}

const CIRCLE_GROUPS: Array<{
  key: ReportCircleGroup["key"];
  color: ReportCircleColor;
  start: number;
  end: number;
  circleLabelKey: "circleRed" | "circleGreen" | "circleYellow";
  headingKey: "avoidHeading" | "consumeHeading" | "followHeading";
}> = [
  {
    key: "avoid",
    color: "red",
    start: 0,
    end: 7,
    circleLabelKey: "circleRed",
    headingKey: "avoidHeading",
  },
  {
    key: "consume",
    color: "green",
    start: 7,
    end: 14,
    circleLabelKey: "circleGreen",
    headingKey: "consumeHeading",
  },
  {
    key: "follow",
    color: "yellow",
    start: 14,
    end: 21,
    circleLabelKey: "circleYellow",
    headingKey: "followHeading",
  },
];

/**
 * Splits the 21 questions into the three 7-point colored-circle groups used by
 * the sample assessment report: red = Avoid, green = Consume more of, yellow
 * = Follow these healthy practices. Advice is included only for unhealthy
 * answers in that group; healthy answers get a short acknowledgment.
 */
function buildCircleGroups(
  answers: Array<YesNo | null>,
  advice: ReportAdviceItem[],
  language: ReportLanguage,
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

    const groupSize = definition.end - definition.start;
    const items = advice.filter(
      (item) => item.index >= definition.start && item.index < definition.end,
    );

    let acknowledgement: string;
    if (answeredCount === 0) {
      acknowledgement = labels.groupNoResponses;
    } else if (healthyCount > 0) {
      acknowledgement =
        language === "hi"
          ? `आप अच्छा कर रहे हैं। इस समूह की ${groupSize} में से ${healthyCount} आदतें पहले से स्वस्थ हैं।`
          : `You are doing good. ${healthyCount} of ${groupSize} habits in this group ${
              healthyCount === 1 ? "is" : "are"
            } already healthy.`;
    } else {
      acknowledgement = labels.groupNoHealthy;
    }

    return {
      key: definition.key,
      color: definition.color,
      circleLabel: labels[definition.circleLabelKey],
      adviceHeading: labels[definition.headingKey],
      score: healthyCount,
      maxScore: 7,
      answeredCount,
      healthyCount,
      unhealthyCount,
      items,
      acknowledgement,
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
  const overall = buildOverall(score, healthyCount, improvementCount, language, labels);
  const advice = buildAdvice(normalized, language, overall.category);
  const circleGroups = buildCircleGroups(normalized, advice, language, labels);

  const improvementSummary =
    improvementCount === 0
      ? tr(
          language,
          "You are doing good — all assessed habits are healthy.",
          "आप अच्छा कर रहे हैं — सभी आकलित आदतें स्वस्थ हैं।",
        )
      : language === "hi"
        ? `${improvementCount} आदतों पर ध्यान देने की ज़रूरत है। नीचे दी गई बुनियादी सलाह अपनाएँ।`
        : `${improvementCount} ${improvementCount === 1 ? "habit needs" : "habits need"} attention. Follow the basic advice below.`;

  const summary: ReportSummary = {
    statusText: overall.explanation,
    improvementSummary,
  };

  const adviceIntro =
    advice.length > 0
      ? language === "hi"
        ? `${patient.name}, इस मूल्यांकन में पाई गई ${improvementCount} अस्वस्थ ${improvementCount === 1 ? "आदत के" : "आदतों के"} लिए बुनियादी सलाह यह है।${improvementCount > 2 ? " एक बार में एक-दो कदमों से शुरुआत करें।" : ""}`
        : `${patient.name}, here is basic advice for the ${improvementCount} unhealthy ${improvementCount === 1 ? "habit" : "habits"} found in this assessment.${improvementCount > 2 ? " Start with one or two steps at a time." : ""}`
      : labels.adviceEmpty;

  const positiveMessage =
    healthyCount > 0
      ? language === "hi"
        ? `आप अच्छा कर रहे हैं। आप पहले से ही ${healthyCount} स्वस्थ ${healthyCount === 1 ? "आदत" : "आदतें"} अपना रहे हैं।`
        : `You are doing good. You already follow ${healthyCount} healthy ${healthyCount === 1 ? "habit" : "habits"}.`
      : labels.positiveEmpty;

  const nextStepsMessage =
    improvementCount > 0
      ? tr(
          language,
          "Follow the basic advice above for 30 days, then repeat this assessment to review your progress.",
          "ऊपर दी गई बुनियादी सलाह को 30 दिन तक अपनाएँ, फिर अपनी प्रगति देखने के लिए यह मूल्यांकन दोबारा करें।",
        )
      : labels.nextStepsAllHealthy;

  return {
    language,
    title: labels.reportTitle,
    subtitle: labels.reportSubtitle,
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
    summary,
    circleGroups,
    advice,
    adviceIntro,
    positiveMessage,
    nextStepsMessage,
    disclaimer: labels.disclaimer,
    resources: buildResources(language),
  };
}
