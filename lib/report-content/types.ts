export type ReportLanguage = "en" | "hi";

/** Raw assessment answer: 1 = Yes, 0 = No. */
export type YesNo = 0 | 1;

export type Impact = "high" | "moderate";

export type LocalizedText = { en: string; hi: string };
export type LocalizedList = { en: string[]; hi: string[] };

export type GuidanceState = {
  /** Explains the patient's current answer / whether improvement is needed. */
  assessment: LocalizedText;
  /** Full, practical advice for this answer. */
  advice: LocalizedText;
  /** Short first step used in priority lists and plans. */
  quickAction: LocalizedText;
  /** Used by lifestyle parameters (suggested daily actions). */
  dailyActions?: LocalizedList;
};

export type QuestionGuidance = {
  shortTitle: LocalizedText;
  impact: Impact;
  /** Healthier alternatives for the 14 food parameters. */
  alternatives?: LocalizedList;
  benefits: LocalizedList;
  healthy: GuidanceState;
  improve: GuidanceState;
};
