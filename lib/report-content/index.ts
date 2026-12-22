import type { LocalizedText, ReportLanguage, QuestionGuidance } from "./types";
import { FOOD_GUIDANCE_1 } from "./food-1";
import { FOOD_GUIDANCE_2 } from "./food-2";
import { LIFESTYLE_GUIDANCE_1 } from "./lifestyle-1";
import { LIFESTYLE_GUIDANCE_2 } from "./lifestyle-2";
import { LIFESTYLE_QUESTIONS } from "../lifestyle-questions";

export * from "./types";
export * from "./copy";

/** All 21 questions in assessment order (0-13 food, 14-20 lifestyle). */
export const QUESTION_GUIDANCE: QuestionGuidance[] = [
  ...FOOD_GUIDANCE_1,
  ...FOOD_GUIDANCE_2,
  ...LIFESTYLE_GUIDANCE_1,
  ...LIFESTYLE_GUIDANCE_2,
];

export function loc(text: LocalizedText, language: ReportLanguage): string {
  return language === "hi" ? text.hi : text.en;
}

export function locList(list: { en: string[]; hi: string[] } | undefined, language: ReportLanguage): string[] {
  if (!list) return [];
  return language === "hi" ? list.hi : list.en;
}

/** Ordered list of the 21 questions for display in the chosen language. */
export function getQuestionText(index: number, language: ReportLanguage): string {
  const q = LIFESTYLE_QUESTIONS[index];
  if (!q) return "";
  return language === "hi" ? q.hi : q.en;
}
