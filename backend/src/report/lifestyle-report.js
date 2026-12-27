// AUTO-GENERATED from lib/lifestyle-report.ts by scripts/sync-backend-report.mjs.
// Do not edit by hand; run "node scripts/sync-backend-report.mjs" from the repo root.
import { QUESTION_GUIDANCE, REPORT_LABELS, } from "./index.js";
export const MAX_LIFESTYLE_SCORE = 21;
export const FOOD_QUESTION_COUNT = 14;
/** Raw answer is Yes when the patient chose Yes (1). */
export function isYes(answer) {
    return answer === 1;
}
/**
 * A healthy answer gives one point:
 * - Questions 1-7 (index 0-6): Yes = 0 points, No = 1 point.
 * - Questions 8-21 (index 7-20): Yes = 1 point, No = 0 points.
 */
export function isHealthyAnswer(index, answer) {
    return index < 7 ? answer === 0 : answer === 1;
}
export function getAnswerPoints(index, answer) {
    return isHealthyAnswer(index, answer) ? 1 : 0;
}
/**
 * Normalize any stored/submitted list into a fixed-length array aligned with
 * the 21 questions. Missing or invalid entries become `null` so callers can
 * skip them safely instead of scoring them as healthy or unhealthy.
 */
export function normalizeLifestyleAnswers(value) {
    const source = Array.isArray(value) ? value : [];
    const normalized = [];
    for (let index = 0; index < MAX_LIFESTYLE_SCORE; index += 1) {
        const entry = source[index];
        if (entry === 0 || entry === false || entry === "0")
            normalized.push(0);
        else if (entry === 1 || entry === true || entry === "1")
            normalized.push(1);
        else
            normalized.push(null);
    }
    return normalized;
}
/** Server-side scoring rule for all 21 raw Yes/No answers (missing entries add 0 points). */
export function calculateLifestyleScore(answers) {
    let score = 0;
    const normalized = normalizeLifestyleAnswers(answers);
    normalized.forEach((answer, index) => {
        if (answer === null)
            return;
        score += getAnswerPoints(index, answer);
    });
    return score;
}
export function getLifestyleCategory(score) {
    // Sample-aligned bands out of 21: POOR below 50% (0-10), AVERAGE 50-75%
    // (11-15), and GOOD above 75% (16-21).
    if (score <= 10)
        return "POOR";
    if (score <= 15)
        return "AVERAGE";
    return "GOOD";
}
export function getScorePercentage(score) {
    return Math.round((Math.max(0, Math.min(MAX_LIFESTYLE_SCORE, score)) / MAX_LIFESTYLE_SCORE) * 100);
}
/** Score band for a 7-point sphere group: POOR 0-3, AVERAGE 4-5, GOOD 6-7. */
export function getGroupCategory(score) {
    if (score <= 3)
        return "POOR";
    if (score <= 5)
        return "AVERAGE";
    return "GOOD";
}
export function getCategoryLabel(category, labels) {
    if (category === "POOR")
        return labels.categoryPoor;
    if (category === "AVERAGE")
        return labels.categoryAverage;
    return labels.categoryGood;
}
export function getBandLabel(category, labels) {
    if (category === "POOR")
        return labels.bandPoor;
    if (category === "AVERAGE")
        return labels.bandAverage;
    return labels.bandGood;
}
/** Raw Yes/No answer for a question, derived from the stored point value (1 = healthy). */
export function storedPointToAnswer(index, point) {
    const healthy = Boolean(point);
    if (index < 7)
        return healthy ? 0 : 1;
    return healthy ? 1 : 0;
}
/** Convert raw answers into the 1 = healthy habit point format stored in health_records.lifestyle_answers. */
export function answersToStoredPoints(answers) {
    const normalized = normalizeLifestyleAnswers(answers);
    return normalized.map((answer, index) => answer === null ? 0 : isHealthyAnswer(index, answer) ? 1 : 0);
}
/**
 * Parse the stored healthy-point array (JSON string or array of 21 values).
 * Returns null when the stored value is missing or has the wrong shape.
 */
export function normalizeStoredPoints(value) {
    let parsed = value;
    if (typeof value === "string") {
        try {
            parsed = JSON.parse(value);
        }
        catch {
            return null;
        }
    }
    if (!Array.isArray(parsed) || parsed.length !== MAX_LIFESTYLE_SCORE)
        return null;
    return parsed.map((entry) => (Number(entry) ? 1 : 0));
}
/** Convert stored health_records.lifestyle_answers back to raw Yes/No answers. */
export function storedPointsToAnswers(points) {
    const normalized = normalizeStoredPoints(points);
    if (!normalized)
        return null;
    return normalized.map((point, index) => storedPointToAnswer(index, point));
}
/** Validate that a payload contains exactly 21 Yes/No answers. */
export function parseYesNoAnswers(value) {
    if (!Array.isArray(value) || value.length !== MAX_LIFESTYLE_SCORE)
        return null;
    const answers = [];
    for (const entry of value) {
        if (entry === 0 || entry === false)
            answers.push(0);
        else if (entry === 1 || entry === true)
            answers.push(1);
        else
            return null;
    }
    return answers;
}
/** Visual status used by the report/UI. `answer` must be the raw Yes/No answer. */
export function getAnswerStatus(index, answer) {
    if (isHealthyAnswer(index, answer))
        return "green";
    return QUESTION_GUIDANCE[index]?.impact === "high" ? "red" : "yellow";
}
export function getScoreBand(score, language) {
    const category = getLifestyleCategory(score);
    const labels = REPORT_LABELS[language];
    return {
        status: (category === "POOR" ? "red" : category === "AVERAGE" ? "yellow" : "green"),
        category,
        label: getCategoryLabel(category, labels),
    };
}
export function formatAssessmentDate(iso, language) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime()))
        return iso;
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
        celebration: (count) => `You are doing good. You already follow ${count} healthy habits.`,
        focus: "Focus Areas",
        welcomeTitle: "Welcome to a healthier you!",
        welcome: "Small, steady steps make the biggest difference. We are glad you took this first step — keep going, and our team is here to support you whenever you are ready.",
    },
    hi: {
        section: "जीवनशैली मूल्यांकन",
        overall: "कुल स्कोर",
        celebration: (count) => `आप अच्छा कर रहे हैं। आप पहले से ही ${count} स्वस्थ आदतें अपना रहे हैं।`,
        focus: "ध्यान देने वाले क्षेत्र",
        welcomeTitle: "एक स्वस्थ आप की ओर स्वागत है!",
        welcome: "छोटे, निरंतर कदम सबसे बड़ा अंतर लाते हैं। हमें खुशी है कि आपने यह पहला कदम उठाया — आगे बढ़ते रहें, और जब भी आप तैयार हों हमारी टीम आपके साथ है।",
    },
};
export function getWelcomeTitle(language) {
    return COPY[language].welcomeTitle;
}
export function getWelcomeMessage(language) {
    return COPY[language].welcome;
}
