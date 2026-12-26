import {
  QUESTION_GUIDANCE,
  REPORT_LABELS,
  loc,
  locList,
  type ReportLabels,
} from "./report-content";
import {
  DEFAULT_RECOMMENDATION_CONFIG,
  indexRecommendationConfig,
  type RecommendationCategoryId,
  type RecommendationEngineConfig,
} from "./recommendation-config";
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
  type LifestyleCategory,
  type LifestyleReport,
  type PriorityLevel,
  type ReportNextStep,
  type ReportOverall,
  type ReportPositiveHabit,
  type ReportRecommendationCategory,
  type ReportRecommendationItem,
  type ReportSummary,
  type ReportLanguage,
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

function joinWithAnd(items: string[], language: ReportLanguage): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  const head = items.slice(0, -1).join(", ");
  const last = items[items.length - 1];
  return language === "hi" ? `${head} और ${last}` : `${head} and ${last}`;
}

function normalizeKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\s\u00a0]+/g, " ")
    .replace(/[.।!]+$/u, "")
    .trim();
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
          "Your lifestyle score is low and several everyday habits need attention. Start with the highest-priority areas in your recommendations and change one or two small habits at a time.",
          "आपका जीवनशैली स्कोर कम है और कई दैनिक आदतों पर ध्यान देने की ज़रूरत है। अपनी सिफारिशों में उच्च प्राथमिकता वाले क्षेत्रों से शुरुआत करें और एक बार में एक-दो छोटी आदतें बदलें।",
        )
      : category === "AVERAGE"
        ? tr(
            language,
            "You already follow some healthy habits and have clear areas to improve. Working steadily on your focus areas can raise your score and help you feel better day to day.",
            "आप पहले से कुछ स्वस्थ आदतें अपना रहे हैं और सुधार के क्षेत्र स्पष्ट हैं। अपने ध्यान वाले क्षेत्रों पर लगातार काम करने से स्कोर बढ़ सकता है और दिनभर की सेहत बेहतर हो सकती है।",
          )
        : tr(
            language,
            "You follow many healthy habits and your lifestyle score is in the good range. Keep protecting these strengths and focus on any remaining areas that need attention.",
            "आप कई स्वस्थ आदतें अपनाते हैं और आपका जीवनशैली स्कोर अच्छी श्रेणी में है। इन सकारात्मक आदतों को बनाए रखें और शेष कमियों पर ध्यान दें।",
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
      `Your lifestyle score is ${score} out of ${MAX_LIFESTYLE_SCORE} (${percentage}%) — ${categoryLabel}`,
      `आपका जीवनशैली स्कोर ${MAX_LIFESTYLE_SCORE} में से ${score} है (${percentage}%) — ${categoryLabel}`,
    ),
    explanation,
    healthyCount,
    improvementCount,
  };
}

function buildPositiveHabits(
  answers: Array<number | null>,
  language: ReportLanguage,
  questionsByIndex: ReturnType<typeof indexRecommendationConfig>["questionsByIndex"],
): ReportPositiveHabit[] {
  const habits: ReportPositiveHabit[] = [];
  const seen = new Set<string>();
  for (let index = 0; index < MAX_LIFESTYLE_SCORE; index += 1) {
    const answer = answers[index];
    if (answer === null || answer === undefined) continue;
    if (!isHealthyAnswer(index, answer as 0 | 1)) continue;
    const questionConfig = questionsByIndex.get(index);
    const guidance = QUESTION_GUIDANCE[index];
    const label = questionConfig
      ? loc(questionConfig.positiveLabel, language)
      : guidance
        ? loc(guidance.shortTitle, language)
        : "";
    const trimmed = label.trim();
    if (!trimmed) continue;
    const key = normalizeKey(trimmed);
    if (seen.has(key)) continue;
    seen.add(key);
    habits.push({ index, label: trimmed });
  }
  return habits;
}

function buildRecommendations(
  answers: Array<number | null>,
  language: ReportLanguage,
  labels: ReportLabels,
  config: RecommendationEngineConfig,
): ReportRecommendationCategory[] {
  const { categoriesById } = indexRecommendationConfig(config);
  const seenAdvice = new Set<string>();
  const seenActions = new Set<string>();
  const itemsByCategory = new Map<RecommendationCategoryId, ReportRecommendationItem[]>();

  for (const categoryConfig of config.categories) {
    const categoryQuestions = config.questions
      .filter((question) => question.categoryId === categoryConfig.id)
      .sort((a, b) => a.questionIndex - b.questionIndex);

    for (const questionConfig of categoryQuestions) {
      const index = questionConfig.questionIndex;
      if (!Number.isInteger(index) || index < 0 || index >= MAX_LIFESTYLE_SCORE) continue;
      const answer = answers[index];
      if (answer === null || answer === undefined) continue;
      // Only unhealthy answers trigger improvement recommendations.
      if (isHealthyAnswer(index, answer as 0 | 1)) continue;

      const guidance = QUESTION_GUIDANCE[index];
      if (!guidance) continue;
      const category = categoriesById.get(questionConfig.categoryId) ?? categoryConfig;

      const title = loc(questionConfig.titleOverride ?? guidance.shortTitle, language).trim();
      const advice = loc(questionConfig.adviceOverride ?? guidance.improve.advice, language).trim();
      if (!advice) continue;
      const adviceKey = normalizeKey(advice);
      if (seenAdvice.has(adviceKey)) continue;

      const impact: PriorityLevel = questionConfig.priorityOverride ?? guidance.impact;
      const priorityLabel = impact === "high" ? labels.priorityHigh : labels.priorityModerate;

      const dailyActions = locList(guidance.improve.dailyActions, language);
      const candidateActions = questionConfig.actionsOverride
        ? locList(questionConfig.actionsOverride, language)
        : dailyActions.length > 0
          ? dailyActions
          : [
              loc(guidance.improve.quickAction, language),
              ...locList(guidance.alternatives, language),
            ];

      const actions: string[] = [];
      for (const candidate of candidateActions) {
        const trimmed = candidate.trim();
        if (!trimmed) continue;
        const key = normalizeKey(trimmed);
        if (!key || seenAdvice.has(key) || seenActions.has(key) || key === adviceKey) continue;
        seenActions.add(key);
        actions.push(trimmed);
      }
      if (actions.length === 0) {
        const fallback = loc(guidance.improve.quickAction, language).trim();
        const fallbackKey = normalizeKey(fallback);
        if (
          fallback &&
          fallbackKey &&
          !seenAdvice.has(fallbackKey) &&
          !seenActions.has(fallbackKey) &&
          fallbackKey !== adviceKey
        ) {
          seenActions.add(fallbackKey);
          actions.push(fallback);
        }
      }

      seenAdvice.add(adviceKey);
      const item: ReportRecommendationItem = {
        index,
        title,
        impact,
        priorityLabel,
        advice,
        actions,
      };
      const current = itemsByCategory.get(category.id) ?? [];
      current.push(item);
      itemsByCategory.set(category.id, current);
    }
  }

  const impactRank: Record<PriorityLevel, number> = { high: 0, moderate: 1 };
  const categories: ReportRecommendationCategory[] = [];
  const emitted = new Set<RecommendationCategoryId>();
  for (const categoryConfig of config.categories) {
    if (emitted.has(categoryConfig.id)) continue;
    const items = itemsByCategory.get(categoryConfig.id);
    if (!items || items.length === 0) continue;
    emitted.add(categoryConfig.id);
    categories.push({
      id: categoryConfig.id,
      title: loc(categoryConfig.title, language),
      items: [...items].sort(
        (a, b) => impactRank[a.impact] - impactRank[b.impact] || a.index - b.index,
      ),
    });
  }
  return categories;
}

function buildNextSteps(
  recommendations: ReportRecommendationCategory[],
  config: RecommendationEngineConfig,
  language: ReportLanguage,
  labels: ReportLabels,
  improvementCount: number,
): { steps: ReportNextStep[]; followUp: string } {
  const { categoriesById } = indexRecommendationConfig(config);
  const steps: ReportNextStep[] = [];
  const seenDetails = new Set<string>();

  for (const category of recommendations) {
    const categoryConfig = categoriesById.get(category.id);
    if (!categoryConfig) continue;
    const detail = loc(categoryConfig.nextStep, language).trim();
    if (!detail) continue;
    const key = normalizeKey(detail);
    if (seenDetails.has(key)) continue;
    seenDetails.add(key);
    steps.push({ categoryId: category.id, title: category.title, detail });
  }

  const followUp =
    improvementCount > 0
      ? tr(
          language,
          "Follow these steps for 30 days, then repeat the 21-point lifestyle assessment to review your progress. If you have a health condition, are pregnant, take medicines or have persistent symptoms, consult a qualified healthcare professional before making major changes.",
          "इन कदमों का 30 दिन तक पालन करें, फिर अपनी प्रगति देखने के लिए 21-अंकीय जीवनशैली मूल्यांकन दोबारा करें। यदि आपको कोई स्वास्थ्य समस्या है, आप गर्भवती हैं, दवाइयाँ लेते हैं या लगातार लक्षण हैं, तो बड़े बदलाव करने से पहले योग्य स्वास्थ्य पेशेवर से परामर्श करें।",
        )
      : tr(
          language,
          "All assessed habits are currently healthy. Repeat the assessment after 30 days to track your progress. For any personal health concern, consult a qualified healthcare professional.",
          "वर्तमान में सभी आकलित आदतें स्वस्थ हैं। अपनी प्रगति देखने के लिए 30 दिन बाद मूल्यांकन दोहराएँ। किसी भी व्यक्तिगत स्वास्थ्य चिंता के लिए योग्य स्वास्थ्य पेशेवर से परामर्श करें।",
        );

  return { steps, followUp };
}

export function buildLifestyleReport(
  input: BuildLifestyleReportInput,
  config: RecommendationEngineConfig = DEFAULT_RECOMMENDATION_CONFIG,
): LifestyleReport {
  const { answers, language, patient } = input;
  const labels = REPORT_LABELS[language];
  const normalized = normalizeLifestyleAnswers(answers);
  const { questionsByIndex } = indexRecommendationConfig(config);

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

  const recommendations = buildRecommendations(normalized, language, labels, config);
  const positiveHabits = buildPositiveHabits(normalized, language, questionsByIndex);
  const { steps, followUp } = buildNextSteps(
    recommendations,
    config,
    language,
    labels,
    improvementCount,
  );

  const focusAreas = recommendations.map((category) => category.title);
  const improvementSummary =
    recommendations.length === 0 || improvementCount === 0
      ? tr(
          language,
          "No improvement areas were identified — your assessed habits are healthy. Keep your current routine going.",
          "सुधार के लिए कोई क्षेत्र नहीं पाया गया — आपकी आकलित आदतें स्वस्थ हैं। अपनी वर्तमान दिनचर्या जारी रखें।",
        )
      : language === "hi"
        ? `${improvementCount} आदतों पर ${recommendations.length} क्षेत्रों में ध्यान देने की ज़रूरत है: ${joinWithAnd(focusAreas, language)}।`
        : `${improvementCount} ${improvementCount === 1 ? "habit needs" : "habits need"} attention across ${recommendations.length} ${recommendations.length === 1 ? "focus area" : "focus areas"}: ${joinWithAnd(focusAreas, language)}.`;

  const summary: ReportSummary = {
    statusText: overall.explanation,
    improvementSummary,
    focusAreas,
  };

  const recommendationsIntro =
    recommendations.length > 0
      ? tr(
          language,
          "The recommendations below cover only the areas that need attention in this assessment, grouped by health category.",
          "नीचे दी गई सिफारिशें केवल उन क्षेत्रों के लिए हैं जिनमें इस मूल्यांकन में सुधार की ज़रूरत है, स्वास्थ्य श्रेणी के अनुसार।",
        )
      : labels.recommendationsEmpty;

  const positiveHabitsIntro =
    positiveHabits.length > 0
      ? tr(
          language,
          `You are already following ${positiveHabits.length} healthy ${positiveHabits.length === 1 ? "habit" : "habits"}. Keep them going.`,
          `आप पहले से ही ${positiveHabits.length} स्वस्थ आदतें अपना रहे हैं। इन्हें जारी रखें।`,
        )
      : labels.positiveEmpty;

  const nextStepsIntro = tr(
    language,
    "Small, consistent steps work best. Focus on these practical actions and build gradually.",
    "छोटे, निरंतर कदम सबसे अच्छा असर लाते हैं। इन व्यावहारिक कार्यों पर ध्यान दें और धीरे-धीरे आगे बढ़ें।",
  );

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
    overall,
    summary,
    recommendations,
    recommendationsIntro,
    positiveHabits,
    positiveHabitsIntro,
    nextSteps: {
      intro: nextStepsIntro,
      steps,
      allHealthyMessage: labels.nextStepsAllHealthy,
      followUp,
    },
    disclaimer: labels.disclaimer,
  };
}
