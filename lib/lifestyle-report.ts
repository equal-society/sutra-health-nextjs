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
export type PriorityLevel = "high" | "moderate";

export type LifestyleQuestion = { en: string; hi: string };

export type ReportAdviceItem = {
  number: number;
  index: number;
  title: string;
  question: string;
  answer: "Yes" | "No";
  answerLabel: string;
  healthy: boolean;
  needsImprovement: boolean;
  status: ScaleStatus;
  statusLabel: string;
  impact: PriorityLevel;
  assessment: string;
  advice: string;
  quickAction: string;
  alternatives: string[];
  dailyActions: string[];
  benefit: string;
};

export type ReportPriority = {
  rank: number;
  number: number;
  index: number;
  title: string;
  priority: PriorityLevel;
  priorityLabel: string;
  why: string;
  action: string;
};

export type ReportPlanSection = {
  title: string;
  advice: string;
  actions: string[];
};

export type RoutineStep = {
  time: string;
  title: string;
  detail: string;
};

export type PositiveHabit = {
  number: number;
  index: number;
  title: string;
  question: string;
  answerLabel: string;
  currentHabit: string;
  encouragement: string;
  whyItMatters: string;
};

export type WeekPlan = {
  week: number;
  title: string;
  focus: string;
  actions: string[];
};

export type ReportFinalSummary = {
  currentAssessment: string;
  majorDietaryConcerns: string;
  positiveHabits: string;
  priorityImprovements: string[];
  followUp: string;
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
  overall: ReportOverall;
  foodAdvice: ReportAdviceItem[];
  lifestyleAdvice: ReportAdviceItem[];
  plan: {
    intro: string;
    topPriorities: ReportPriority[];
    topPrioritiesEmpty: string;
    dailyFoodPlan: string[];
    activity: ReportPlanSection;
    hydration: ReportPlanSection;
    sleep: ReportPlanSection;
    stress: ReportPlanSection;
    routine: RoutineStep[];
  };
  positiveHabits: PositiveHabit[];
  positiveHabitsIntro: string;
  thirtyDayPlan: WeekPlan[];
  finalSummary: ReportFinalSummary;
  disclaimer: string;
};

export type BuildLifestyleReportInput = {
  answers: YesNo[];
  language: ReportLanguage;
  patient: {
    name: string;
    age?: number | null;
    gender?: string | null;
    patientCode: string;
    assessmentId: string;
    assessmentDate: string;
  };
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

/** Server-side scoring rule for all 21 raw Yes/No answers. */
export function calculateLifestyleScore(answers: YesNo[]): number {
  let score = 0;
  for (let index = 0; index < MAX_LIFESTYLE_SCORE; index += 1) {
    const answer: YesNo = answers[index] === 1 ? 1 : 0;
    score += getAnswerPoints(index, answer);
  }
  return score;
}

export function getLifestyleCategory(score: number): LifestyleCategory {
  if (score <= 7) return "POOR";
  if (score <= 14) return "AVERAGE";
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
export function answersToStoredPoints(answers: YesNo[]): YesNo[] {
  return answers.map((answer, index) => (isHealthyAnswer(index, answer) ? 1 : 0));
}

/** Convert stored health_records.lifestyle_answers back to raw Yes/No answers. */
export function storedPointsToAnswers(points: number[] | null | undefined): YesNo[] | null {
  if (!Array.isArray(points) || points.length !== MAX_LIFESTYLE_SCORE) return null;
  return points.map((point, index) => storedPointToAnswer(index, Number(point) ? 1 : 0));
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
    celebration: (count: number) => `You are already following ${count} healthy habits. Keep them going.`,
    focus: "Focus Areas",
    welcomeTitle: "Welcome to a healthier you!",
    welcome:
      "Small, steady steps make the biggest difference. We are glad you took this first step — keep going, and our team is here to support you whenever you are ready.",
  },
  hi: {
    section: "जीवनशैली मूल्यांकन",
    overall: "कुल स्कोर",
    celebration: (count: number) => `आप पहले से ही ${count} स्वस्थ आदतें अपना रहे हैं। इसे जारी रखें।`,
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
