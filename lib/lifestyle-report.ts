import {
  QUESTION_GUIDANCE,
  REPORT_LABELS,
  type ReportLanguage,
  type YesNo,
  type ReportLabels,
} from "./report-content";

export type { ReportLanguage, YesNo, ReportLabels } from "./report-content";

export type LifestyleCategory = "POOR" | "AVERAGE" | "GOOD";
export type ScaleStatus = "green" | "yellow" | "red";
export type ReportCircleColor = "red" | "green" | "yellow";

export type LifestyleQuestion = { en: string; hi: string };

/**
 * Basic advice for a single unhealthy answer. Healthy answers never create an
 * advice item; they only get a short "You are doing good" acknowledgement.
 * Deliberately stores no original question, Yes/No answer or long explanation.
 */
export type ReportAdviceItem = {
  /** Zero-based assessment question index used internally for ordering. */
  index: number;
  /** Short display title for the habit. */
  title: string;
  /** Short, basic advice for this unhealthy habit. */
  advice: string;
};

export type ReportSummary = {
  /** Short description of the current wellness status (score band summary). */
  statusText: string;
  /** Brief, dynamic summary of the unhealthy habits or healthy status. */
  improvementSummary: string;
};

/**
 * One of the three colored-circle groups in Section C. Each group always
 * contains seven questions, so its score is reported out of 7.
 */
export type ReportCircleGroup = {
  key: "avoid" | "consume" | "follow";
  color: ReportCircleColor;
  /** Localized circle name (for example "Red circle"). */
  circleLabel: string;
  /** Localized advice heading (for example "Avoid"). */
  adviceHeading: string;
  score: number;
  maxScore: 7;
  answeredCount: number;
  healthyCount: number;
  unhealthyCount: number;
  /** Short basic advice for unhealthy answers in this group only. */
  items: ReportAdviceItem[];
  /** Healthy-progress acknowledgement or a safe missing-answer message. */
  acknowledgement: string;
};

export type HealthMeasurementsInput = {
  systolicBp?: number | null;
  diastolicBp?: number | null;
  heartRate?: number | null;
  weightKg?: number | null;
  heightCm?: number | null;
  bmi?: number | null;
  bloodSugar?: string | null;
  existingHealthConditions?: string | null;
  currentSymptoms?: string | null;
  additionalNotes?: string | null;
};

/** Display-ready health assessment row (vitals, BMI or recorded history). */
export type ReportHealthItem = {
  key: string;
  label: string;
  value: string;
  category?: string | null;
  tone?: ScaleStatus | null;
  wide?: boolean;
};

export type ReportHealth = {
  items: ReportHealthItem[];
};

export type ReportResource = {
  key: string;
  label: string;
  value: string;
  href: string | null;
};

export type ReportResources = {
  heading: string;
  items: ReportResource[];
};

export type ReportPatient = {
  name: string;
  age: number | null;
  gender: string | null;
  patientCode: string;
  assessmentId: string;
  assessmentDate: string;
  assessmentDateLabel: string;
};

export type ReportOverall = {
  score: number;
  maxScore: 21;
  percentage: number;
  category: LifestyleCategory;
  categoryLabel: string;
  status: ScaleStatus;
  title: string;
  explanation: string;
  healthyCount: number;
  improvementCount: number;
};

export type LifestyleReport = {
  language: ReportLanguage;
  title: string;
  subtitle: string;
  labels: ReportLabels;
  patient: ReportPatient;
  health: ReportHealth;
  overall: ReportOverall;
  summary: ReportSummary;
  circleGroups: ReportCircleGroup[];
  advice: ReportAdviceItem[];
  adviceIntro: string;
  positiveMessage: string;
  nextStepsMessage: string;
  disclaimer: string;
  resources: ReportResources;
};

export type BuildLifestyleReportInput = {
  answers: Array<YesNo | null | undefined>;
  language: ReportLanguage;
  patient: {
    name: string;
    age?: number | null;
    gender?: string | null;
    patientCode: string;
    assessmentId: string;
    assessmentDate: string;
  };
  /** Optional recorded measurements and health history from the screening. */
  health?: HealthMeasurementsInput | null;
};

export const MAX_LIFESTYLE_SCORE = 21;
export const FOOD_QUESTION_COUNT = 14;

/** Raw answer is Yes when the patient chose Yes (1). */
export function isYes(answer: YesNo): boolean {
  return answer === 1;
}

/**
 * A healthy answer gives one point:
 * - Questions 1-7 (index 0-6): Yes = 0 points, No = 1 point.
 * - Questions 8-21 (index 7-20): Yes = 1 point, No = 0 points.
 */
export function isHealthyAnswer(index: number, answer: YesNo): boolean {
  return index < 7 ? answer === 0 : answer === 1;
}

export function getAnswerPoints(index: number, answer: YesNo): 0 | 1 {
  return isHealthyAnswer(index, answer) ? 1 : 0;
}

/**
 * Normalize any stored/submitted list into a fixed-length array aligned with
 * the 21 questions. Missing or invalid entries become `null` so callers can
 * skip them safely instead of scoring them as healthy or unhealthy.
 */
export function normalizeLifestyleAnswers(value: unknown): Array<YesNo | null> {
  const source = Array.isArray(value) ? value : [];
  const normalized: Array<YesNo | null> = [];
  for (let index = 0; index < MAX_LIFESTYLE_SCORE; index += 1) {
    const entry = source[index];
    if (entry === 0 || entry === false || entry === "0") normalized.push(0);
    else if (entry === 1 || entry === true || entry === "1") normalized.push(1);
    else normalized.push(null);
  }
  return normalized;
}

/** Server-side scoring rule for all 21 raw Yes/No answers (missing entries add 0 points). */
export function calculateLifestyleScore(answers: Array<YesNo | null | undefined>): number {
  let score = 0;
  const normalized = normalizeLifestyleAnswers(answers);
  normalized.forEach((answer, index) => {
    if (answer === null) return;
    score += getAnswerPoints(index, answer);
  });
  return score;
}

export function getLifestyleCategory(score: number): LifestyleCategory {
  // Sample-aligned bands out of 21: POOR below 50% (0-10), AVERAGE 50-75%
  // (11-15), and GOOD above 75% (16-21).
  if (score <= 10) return "POOR";
  if (score <= 15) return "AVERAGE";
  return "GOOD";
}

export function getScorePercentage(score: number): number {
  return Math.round((Math.max(0, Math.min(MAX_LIFESTYLE_SCORE, score)) / MAX_LIFESTYLE_SCORE) * 100);
}

export function getCategoryLabel(category: LifestyleCategory, labels: ReportLabels): string {
  if (category === "POOR") return labels.categoryPoor;
  if (category === "AVERAGE") return labels.categoryAverage;
  return labels.categoryGood;
}

/** Raw Yes/No answer for a question, derived from the stored point value (1 = healthy). */
export function storedPointToAnswer(index: number, point: number): YesNo {
  const healthy = Boolean(point);
  if (index < 7) return healthy ? 0 : 1;
  return healthy ? 1 : 0;
}

/** Convert raw answers into the 1 = healthy habit point format stored in health_records.lifestyle_answers. */
export function answersToStoredPoints(answers: Array<YesNo | null | undefined>): YesNo[] {
  const normalized = normalizeLifestyleAnswers(answers);
  return normalized.map((answer, index) =>
    answer === null ? 0 : isHealthyAnswer(index, answer) ? 1 : 0,
  );
}

/**
 * Parse the stored healthy-point array (JSON string or array of 21 values).
 * Returns null when the stored value is missing or has the wrong shape.
 */
export function normalizeStoredPoints(value: unknown): number[] | null {
  let parsed = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(parsed) || parsed.length !== MAX_LIFESTYLE_SCORE) return null;
  return parsed.map((entry) => (Number(entry) ? 1 : 0));
}

/** Convert stored health_records.lifestyle_answers back to raw Yes/No answers. */
export function storedPointsToAnswers(points: unknown): YesNo[] | null {
  const normalized = normalizeStoredPoints(points);
  if (!normalized) return null;
  return normalized.map((point, index) => storedPointToAnswer(index, point));
}

/** Validate that a payload contains exactly 21 Yes/No answers. */
export function parseYesNoAnswers(value: unknown): YesNo[] | null {
  if (!Array.isArray(value) || value.length !== MAX_LIFESTYLE_SCORE) return null;
  const answers: YesNo[] = [];
  for (const entry of value) {
    if (entry === 0 || entry === false) answers.push(0);
    else if (entry === 1 || entry === true) answers.push(1);
    else return null;
  }
  return answers;
}

/** Visual status used by the report/UI. `answer` must be the raw Yes/No answer. */
export function getAnswerStatus(index: number, answer: YesNo): ScaleStatus {
  if (isHealthyAnswer(index, answer)) return "green";
  return QUESTION_GUIDANCE[index]?.impact === "high" ? "red" : "yellow";
}

export function getScoreBand(score: number, language: ReportLanguage) {
  const category = getLifestyleCategory(score);
  const labels = REPORT_LABELS[language];
  return {
    status: (category === "POOR" ? "red" : category === "AVERAGE" ? "yellow" : "green") as ScaleStatus,
    category,
    label: getCategoryLabel(category, labels),
  };
}

export function formatAssessmentDate(iso: string, language: ReportLanguage): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(language === "hi" ? "hi-IN" : "en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

const COPY = {
  en: {
    section: "Lifestyle Assessment",
    overall: "Overall Score",
    celebration: (count: number) => `You are doing good. You already follow ${count} healthy habits.`,
    focus: "Focus Areas",
    welcomeTitle: "Welcome to a healthier you!",
    welcome:
      "Small, steady steps make the biggest difference. We are glad you took this first step — keep going, and our team is here to support you whenever you are ready.",
  },
  hi: {
    section: "जीवनशैली मूल्यांकन",
    overall: "कुल स्कोर",
    celebration: (count: number) => `आप अच्छा कर रहे हैं। आप पहले से ही ${count} स्वस्थ आदतें अपना रहे हैं।`,
    focus: "ध्यान देने वाले क्षेत्र",
    welcomeTitle: "एक स्वस्थ आप की ओर स्वागत है!",
    welcome:
      "छोटे, निरंतर कदम सबसे बड़ा अंतर लाते हैं। हमें खुशी है कि आपने यह पहला कदम उठाया — आगे बढ़ते रहें, और जब भी आप तैयार हों हमारी टीम आपके साथ है।",
  },
} as const;

export function getWelcomeTitle(language: ReportLanguage) {
  return COPY[language].welcomeTitle;
}

export function getWelcomeMessage(language: ReportLanguage) {
  return COPY[language].welcome;
}
