// AUTO-GENERATED from lib/report-content/index.ts by scripts/sync-backend-report.mjs.
// Do not edit by hand; run "node scripts/sync-backend-report.mjs" from the repo root.
import { FOOD_GUIDANCE_1 } from "./food-1.js";
import { FOOD_GUIDANCE_2 } from "./food-2.js";
import { LIFESTYLE_GUIDANCE_1 } from "./lifestyle-1.js";
import { LIFESTYLE_GUIDANCE_2 } from "./lifestyle-2.js";
import { LIFESTYLE_QUESTIONS } from "./lifestyle-questions.js";
export * from "./types.js";
export * from "./copy.js";
/** All 21 questions in assessment order (0-13 food, 14-20 lifestyle). */
export const QUESTION_GUIDANCE = [
    ...FOOD_GUIDANCE_1,
    ...FOOD_GUIDANCE_2,
    ...LIFESTYLE_GUIDANCE_1,
    ...LIFESTYLE_GUIDANCE_2,
];
export function loc(text, language) {
    return language === "hi" ? text.hi : text.en;
}
export function locList(list, language) {
    if (!list)
        return [];
    return language === "hi" ? list.hi : list.en;
}
/** Ordered list of the 21 questions for display in the chosen language. */
export function getQuestionText(index, language) {
    const q = LIFESTYLE_QUESTIONS[index];
    if (!q)
        return "";
    return language === "hi" ? q.hi : q.en;
}
