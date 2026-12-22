import {
  QUESTION_GUIDANCE,
  REPORT_LABELS,
  getQuestionText,
  loc,
  locList,
  type ReportLabels,
} from "./report-content";
import {
  MAX_LIFESTYLE_SCORE,
  calculateLifestyleScore,
  formatAssessmentDate,
  getAnswerStatus,
  getCategoryLabel,
  getLifestyleCategory,
  getScorePercentage,
  isHealthyAnswer,
  isYes,
  type BuildLifestyleReportInput,
  type LifestyleCategory,
  type LifestyleReport,
  type PositiveHabit,
  type PriorityLevel,
  type ReportAdviceItem,
  type ReportOverall,
  type ReportPlanSection,
  type ReportPriority,
  type RoutineStep,
  type WeekPlan,
  type YesNo,
} from "./lifestyle-report";

function tr(language: "en" | "hi", en: string, hi: string): string {
  return language === "hi" ? hi : en;
}

function localizeGender(gender: string | null | undefined, language: "en" | "hi"): string | null {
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

function joinList(items: string[], language: "en" | "hi", emptyText?: string): string {
  if (items.length === 0) return emptyText ?? tr(language, "None reported", "कोई नहीं");
  return items.join(language === "hi" ? ", " : ", ");
}

function buildAdviceItem(
  index: number,
  answer: YesNo,
  language: "en" | "hi",
  labels: ReportLabels,
): ReportAdviceItem {
  const guidance = QUESTION_GUIDANCE[index];
  if (!guidance) {
    throw new Error(`Missing lifestyle guidance for question ${index + 1}.`);
  }
  const healthy = isHealthyAnswer(index, answer);
  const state = healthy ? guidance.healthy : guidance.improve;
  const benefits = locList(guidance.benefits, language);
  const alternatives = locList(guidance.alternatives, language);
  const dailyActions = locList(state.dailyActions, language);

  return {
    number: index + 1,
    index,
    title: loc(guidance.shortTitle, language),
    question: getQuestionText(index, language),
    answer: isYes(answer) ? "Yes" : "No",
    answerLabel: isYes(answer) ? labels.yes : labels.no,
    healthy,
    needsImprovement: !healthy,
    status: getAnswerStatus(index, answer),
    statusLabel: healthy ? labels.healthyHabit : labels.needsImprovement,
    impact: guidance.impact,
    assessment: loc(state.assessment, language),
    advice: loc(state.advice, language),
    quickAction: loc(state.quickAction, language),
    alternatives,
    dailyActions: dailyActions.length > 0 ? dailyActions : [loc(state.quickAction, language)],
    benefit: benefits[0] ?? "",
  };
}

function buildOverall(score: number, healthyCount: number, language: "en" | "hi", labels: ReportLabels): ReportOverall {
  const category: LifestyleCategory = getLifestyleCategory(score);
  const percentage = getScorePercentage(score);
  const status = category === "POOR" ? "red" : category === "AVERAGE" ? "yellow" : "green";
  const improvementCount = MAX_LIFESTYLE_SCORE - healthyCount;
  const categoryLabel = getCategoryLabel(category, labels);

  const explanation =
    category === "POOR"
      ? tr(
          language,
          `Your lifestyle score is low and several everyday habits need attention. Start with the highest-priority areas in your plan and change one or two small habits at a time.`,
          `आपका जीवनशैली स्कोर कम है और कई दैनिक आदतों पर ध्यान देने की ज़रूरत है। अपनी योजना के उच्च प्राथमिकता वाले क्षेत्रों से शुरुआत करें और एक बार में एक-दो छोटी आदतें बदलें।`,
        )
      : category === "AVERAGE"
        ? tr(
            language,
            `You already follow some healthy habits and have clear areas to improve. Working steadily on your priority areas can raise your score and help you feel better day to day.`,
            `आप पहले से कुछ स्वस्थ आदतें अपना रहे हैं और सुधार के क्षेत्र स्पष्ट हैं। अपने प्राथमिकता वाले क्षेत्रों पर लगातार काम करने से स्कोर बढ़ सकता है और दिनभर की सेहत बेहतर हो सकती है।`,
          )
        : tr(
            language,
            `You follow many healthy habits and your lifestyle score is in the good range. Keep protecting these strengths and focus on the remaining areas that need attention.`,
            `आप कई स्वस्थ आदतें अपनाते हैं और आपका जीवनशैली स्कोर अच्छी श्रेणी में है। इन सकारात्मक आदतों को बनाए रखें और शेष कमियों पर ध्यान दें।`,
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

function buildPriorities(
  foodAdvice: ReportAdviceItem[],
  lifestyleAdvice: ReportAdviceItem[],
  labels: ReportLabels,
): ReportPriority[] {
  const impactRank: Record<PriorityLevel, number> = { high: 0, moderate: 1 };
  return [...foodAdvice, ...lifestyleAdvice]
    .filter((item) => item.needsImprovement)
    .sort((a, b) => impactRank[a.impact] - impactRank[b.impact] || a.index - b.index)
    .slice(0, 5)
    .map((item, i) => ({
      rank: i + 1,
      number: item.number,
      index: item.index,
      title: item.title,
      priority: item.impact,
      priorityLabel: item.impact === "high" ? labels.priorityHigh : labels.priorityModerate,
      why: item.assessment,
      action: item.quickAction,
    }));
}

function buildDailyFoodPlan(
  foodAdvice: ReportAdviceItem[],
  language: "en" | "hi",
): string[] {
  const impactRank: Record<PriorityLevel, number> = { high: 0, moderate: 1 };
  const needs = [...foodAdvice]
    .filter((item) => item.needsImprovement)
    .sort((a, b) => impactRank[a.impact] - impactRank[b.impact] || a.index - b.index);
  const plan: string[] = [];

  if (needs.length > 0) {
    for (const item of needs.slice(0, 5)) {
      plan.push(`${item.title}: ${item.quickAction}`);
    }
    const needsIndex = (index: number) => needs.some((item) => item.index === index);
    if (needsIndex(7) || needsIndex(9) || needsIndex(10)) {
      plan.push(
        tr(
          language,
          "Build lunch and dinner plates with half vegetables, one quarter whole grains and one quarter pulses, curd or other protein.",
          "दोपहर और रात की प्लेट में आधा हिस्सा सब्ज़ियाँ, चौथाई साबुत अनाज और चौथाई दाल, दही या अन्य प्रोटीन रखें।",
        ),
      );
    } else {
      plan.push(
        tr(
          language,
          "Keep using the balanced plate at meals: half vegetables, one quarter whole grains and one quarter protein.",
          "भोजन में संतुलित प्लेट बनाए रखें: आधा हिस्सा सब्ज़ियाँ, चौथाई साबुत अनाज और चौथाई प्रोटीन।",
        ),
      );
    }
    if (needsIndex(0) || needsIndex(1) || needsIndex(2) || needsIndex(3)) {
      plan.push(
        tr(
          language,
          "Keep a ready-to-eat healthy snack within reach (fruit, roasted chana or sprouts) so packaged, fried or sweet snacks are easier to avoid.",
          "ताज़ा फल, भुना चना या अंकुरित अनाज जैसा स्वस्थ स्नैक पास रखें ताकि पैकेज्ड, तले-भुने या मीठे स्नैक्स से बचना आसान हो।",
        ),
      );
    }
  } else {
    for (const item of foodAdvice.slice(0, 4)) {
      plan.push(`${item.title}: ${item.quickAction}`);
    }
    plan.push(
      tr(
        language,
        "All 14 food answers are healthy. Keep your balanced plate, regular meal times and varied seasonal foods, and continue choosing whole grains, pulses, fruits and vegetables daily.",
        "भोजन से जुड़े सभी 14 उत्तर स्वस्थ हैं। अपनी संतुलित प्लेट, नियमित भोजन समय और विविध मौसमी भोजन बनाए रखें तथा रोज़ साबुत अनाज, दालें, फल और सब्ज़ियाँ चुनते रहें।",
      ),
    );
  }

  return plan;
}

function buildActivityPlan(item: ReportAdviceItem, labels: ReportLabels): ReportPlanSection {
  return {
    title: labels.activityTitle,
    advice: `${item.assessment} ${item.advice}`,
    actions: item.dailyActions,
  };
}

function buildHydrationPlan(item: ReportAdviceItem, labels: ReportLabels): ReportPlanSection {
  return {
    title: labels.hydrationTitle,
    advice: `${item.assessment} ${item.advice}`,
    actions: item.dailyActions,
  };
}

function buildSleepAndStressPlans(
  item: ReportAdviceItem,
  labels: ReportLabels,
  language: "en" | "hi",
): { sleep: ReportPlanSection; stress: ReportPlanSection } {
  const sleepActions = item.healthy
    ? [
        tr(language, "Keep your regular sleep and wake times, including weekends", "सप्ताहांत सहित सोने और उठने का समय नियमित रखें"),
        tr(language, "Keep the bedroom dark, quiet and cool, and aim for 7-8 hours of sleep", "शयनकक्ष अंधेरा, शांत और ठंडा रखें, और 7-8 घंटे की नींद का लक्ष्य रखें"),
        tr(language, "Keep a calm, screen-free wind-down before bed", "सोने से पहले शांत, स्क्रीन-मुक्त विश्राम की आदत बनाए रखें"),
      ]
    : [
        tr(language, "Fix a consistent sleep and wake time, and aim for 7-8 hours of sleep", "सोने और उठने का समय नियमित करें और 7-8 घंटे की नींद का लक्ष्य रखें"),
        tr(language, "Stop screens 30-60 minutes before bed and dim the lights", "सोने से 30-60 मिनट पहले स्क्रीन बंद करें और रोशनी कम करें"),
        tr(language, "Keep the bedroom dark and quiet; avoid caffeine close to bedtime", "शयनकक्ष अंधेरा और शांत रखें; सोने से पहले कैफीन से बचें"),
      ];
  const stressActions = item.healthy
    ? [
        tr(language, "Take 5-10 minutes for slow breathing, meditation or quiet time", "धीमी श्वास, ध्यान या शांत समय के लिए 5-10 मिनट निकालें"),
        tr(language, "Make time for a relaxing hobby or time in nature", "सुकून देने वाले शौक या प्रकृति में समय के लिए समय निकालें"),
        tr(language, "Stay connected with people you trust", "भरोसेमंद लोगों से जुड़े रहें"),
      ]
    : [
        tr(language, "Practise 5-10 minutes of slow breathing or meditation daily", "रोज़ 5-10 मिनट धीमी श्वास या ध्यान का अभ्यास करें"),
        tr(language, "Try gentle yoga or stretching, and spend some time outdoors", "हल्का योग या स्ट्रेचिंग करें और कुछ समय बाहर बिताएँ"),
        tr(language, "Share how you feel with someone you trust; seek professional support if stress feels hard to manage", "अपनी भावनाएँ भरोसेमंद व्यक्ति से साझा करें; तनाव संभालना कठिन लगे तो पेशेवर सहायता लें"),
      ];

  const sleepAdvice = item.healthy
    ? tr(
        language,
        "You report getting proper sleep. Keep protecting your sleep routine with consistent timings and a calm wind-down.",
        "आप पर्याप्त नींद लेने की बात बताते हैं। नियमित समय और शांत विश्राम के साथ अपनी नींद की दिनचर्या बचाए रखें।",
      )
    : tr(
        language,
        "Your answer suggests sleep may need attention. A regular sleep-wake schedule, 7-8 hours of sleep and a screen-free bedtime routine can help your energy and mood.",
        "आपका उत्तर बताता है कि नींद पर ध्यान देने की ज़रूरत हो सकती है। सोने-उठने का नियमित समय, 7-8 घंटे की नींद और सोने से पहले स्क्रीन-मुक्त दिनचर्या ऊर्जा और मनोदशा में मदद कर सकती है।",
      );
  const stressAdvice = item.healthy
    ? tr(
        language,
        "You report living stress-free. Keep your relaxation practices and protect time for rest, hobbies and supportive relationships.",
        "आप तनावमुक्त जीवन की बात बताते हैं। अपने विश्राम अभ्यास बनाए रखें और आराम, शौक तथा सहयोगी रिश्तों के लिए समय बचाएँ।",
      )
    : tr(
        language,
        "Your answer suggests stress may be affecting you. Daily slow breathing, gentle movement, time outdoors and talking to someone you trust can help; seek a qualified health professional if stress or low mood persists.",
        "आपका उत्तर बताता है कि तनाव आपको प्रभावित कर सकता है। रोज़ धीमी श्वास, हल्की गतिविधि, बाहर समय और भरोसेमंद व्यक्ति से बात मदद कर सकते हैं; तनाव या मनोदशा लंबे समय तक ठीक न हो तो योग्य स्वास्थ्य पेशेवर से मिलें।",
      );

  return {
    sleep: { title: labels.sleepTitle, advice: sleepAdvice, actions: sleepActions },
    stress: { title: labels.stressTitle, advice: stressAdvice, actions: stressActions },
  };
}

function buildRoutine(
  adviceByIndex: Map<number, ReportAdviceItem>,
  language: "en" | "hi",
): RoutineStep[] {
  const needs = (index: number) => adviceByIndex.get(index)?.needsImprovement ?? false;
  const times = {
    morning: tr(language, "Morning", "सुबह"),
    breakfast: tr(language, "Breakfast", "नाश्ता"),
    lunch: tr(language, "Lunch", "दोपहर का भोजन"),
    evening: tr(language, "Evening", "शाम"),
    dinner: tr(language, "Dinner", "रात का भोजन"),
    bedtime: tr(language, "Bedtime", "सोने से पहले"),
  };

  const morningDetail = [
    needs(14)
      ? tr(language, "Start with a 10-minute walk after waking and add 5 minutes every few days.", "उठने के बाद 10 मिनट की सैर से शुरुआत करें और हर कुछ दिनों में 5 मिनट बढ़ाएँ।")
      : tr(language, "Continue your 30 minutes of walking, yoga, exercise or pranayama.", "रोज़ की 30 मिनट की सैर, योग, व्यायाम या प्राणायाम जारी रखें।"),
    needs(15)
      ? tr(language, "Spend 10-15 minutes in gentle morning sunlight on a balcony or during your walk.", "बालकनी में या सैर के दौरान 10-15 मिनट हल्की सुबह की धूप लें।")
      : tr(language, "Get your usual morning sunlight and open the curtains.", "सुबह की सामान्य धूप लें और पर्दे खोलें।"),
  ].join(" ");

  const breakfastDetail = [
    needs(20)
      ? tr(language, "Fix a regular breakfast time and avoid skipping it.", "नाश्ते का समय नियमित करें और उसे न छोड़ें।")
      : tr(language, "Keep your regular breakfast time.", "नाश्ते का नियमित समय बनाए रखें।"),
    tr(language, "Start with a glass of water.", "एक गिलास पानी से दिन की शुरुआत करें।"),
    needs(8)
      ? tr(language, "Add one seasonal fruit.", "एक मौसमी फल जोड़ें।")
      : tr(language, "Include your usual seasonal fruit.", "अपना सामान्य मौसमी फल शामिल करें।"),
  ].join(" ");

  const lunchDetail = [
    needs(7)
      ? tr(language, "Fill half the plate with seasonal vegetables or salad.", "प्लेट का आधा हिस्सा मौसमी सब्ज़ियों या सलाद से भरें।")
      : tr(language, "Keep vegetables or salad on half the plate.", "प्लेट के आधे हिस्से में सब्ज़ियाँ या सलाद रखें।"),
    needs(10)
      ? tr(language, "Add one serving of dal, beans or sprouts.", "दाल, बीन्स या अंकुरित अनाज की एक सर्विंग जोड़ें।")
      : tr(language, "Keep your serving of dal, beans or sprouts.", "दाल, बीन्स या अंकुरित अनाज की सर्विंग रखें।"),
    needs(9)
      ? tr(language, "Choose whole wheat roti, millets or parboiled rice.", "साबुत गेहूं की रोटी, मोटे अनाज या उबला चावल चुनें।")
      : tr(language, "Keep your whole grain or millet choice.", "अपना साबुत अनाज या मोटे अनाज का विकल्प बनाए रखें।"),
  ].join(" ");

  const eveningDetail = [
    needs(0) || needs(1) || needs(2) || needs(3)
      ? tr(language, "Choose fruit, roasted chana, sprouts or buttermilk instead of fried, packaged or sugary snacks.", "तले-भुने, पैकेज्ड या मीठे स्नैक्स की जगह फल, भुना चना, अंकुरित अनाज या छाछ चुनें।")
      : tr(language, "Continue choosing fresh fruit, roasted chana or homemade snacks.", "ताज़ा फल, भुना चना या घर के बने स्नैक्स चुनते रहें।"),
    needs(14)
      ? tr(language, "Take a short 10-minute walk.", "10 मिनट की छोटी सैर करें।")
      : tr(language, "Take a short walk or movement break.", "थोड़ी सैर या गतिविधि का विराम लें।"),
  ].join(" ");

  const dinnerDetail = [
    needs(20)
      ? tr(language, "Finish dinner 2-3 hours before sleep and use a smaller plate.", "सोने से 2-3 घंटे पहले रात का भोजन पूरा करें और छोटी प्लेट लें।")
      : tr(language, "Keep your fixed dinner time, comfortable portions and a 2-3 hour gap before sleep.", "रात के भोजन का निश्चित समय, आरामदायक मात्रा और सोने से पहले 2-3 घंटे का अंतर बनाए रखें।"),
    needs(12)
      ? tr(language, "Measure your oil and steam, boil or grill instead of frying.", "तेल मापकर लें और तलने की जगह भाप, उबाल या ग्रिल करें।")
      : tr(language, "Keep using little oil and steaming, boiling or grilling.", "कम तेल और भाप, उबाल या ग्रिल विधि जारी रखें।"),
    tr(language, "Add vegetables or salad to the plate.", "प्लेट में सब्ज़ियाँ या सलाद ज़रूर शामिल करें।"),
  ].join(" ");

  const bedtimeDetail = [
    needs(18)
      ? tr(language, "Stop screens 30-60 minutes before bed, dim the lights and practise 5 minutes of slow breathing.", "सोने से 30-60 मिनट पहले स्क्रीन बंद करें, रोशनी कम करें और 5 मिनट धीमी श्वास का अभ्यास करें।")
      : tr(language, "Keep your regular sleep time, screen-free wind-down and 5-10 minutes of relaxation.", "सोने का नियमित समय, स्क्रीन-मुक्त विश्राम और 5-10 मिनट के आराम अभ्यास को बनाए रखें।"),
    needs(19)
      ? tr(language, "Keep the bedroom screen-free and plan ahead for social pressure around tobacco, alcohol or drugs.", "शयनकक्ष को स्क्रीन-मुक्त रखें और तम्बाकू, शराब या नशे के सामाजिक दबाव के लिए पहले से योजना बनाएँ।")
      : tr(language, "Keep screens out of the bedroom and protect your sleep from late-night scrolling.", "शयनकक्ष से स्क्रीन दूर रखें और देर रात स्क्रॉलिंग से अपनी नींद बचाएँ।"),
  ].join(" ");

  return [
    { time: times.morning, title: tr(language, "Wake up & move", "उठना और गतिविधि"), detail: morningDetail },
    { time: times.breakfast, title: tr(language, "Breakfast & hydration", "नाश्ता और पानी"), detail: breakfastDetail },
    { time: times.lunch, title: tr(language, "Balanced lunch", "संतुलित दोपहर का भोजन"), detail: lunchDetail },
    { time: times.evening, title: tr(language, "Smart snack & walk", "सही स्नैक और सैर"), detail: eveningDetail },
    { time: times.dinner, title: tr(language, "Light, timely dinner", "हल्का और समय पर रात का भोजन"), detail: dinnerDetail },
    { time: times.bedtime, title: tr(language, "Sleep & relax", "नींद और विश्राम"), detail: bedtimeDetail },
  ];
}

function buildPositiveHabits(
  answers: YesNo[],
  language: "en" | "hi",
  labels: ReportLabels,
): PositiveHabit[] {
  const habits: PositiveHabit[] = [];
  answers.forEach((answer, index) => {
    if (!isHealthyAnswer(index, answer)) return;
    const guidance = QUESTION_GUIDANCE[index];
    if (!guidance) return;
    const state = guidance.healthy;
    const why = locList(guidance.benefits, language)[0] ?? loc(state.advice, language);
    habits.push({
      number: index + 1,
      index,
      title: loc(guidance.shortTitle, language),
      question: getQuestionText(index, language),
      answerLabel: labels.healthyHabit,
      currentHabit: loc(state.assessment, language),
      encouragement: `${tr(language, "Keep it up!", "इसे बनाए रखें!")} ${loc(state.quickAction, language)}`,
      whyItMatters: why,
    });
  });
  return habits;
}

function buildThirtyDayPlan(
  topPriorities: ReportPriority[],
  positiveHabits: PositiveHabit[],
  foodPlan: string[],
  activity: ReportPlanSection,
  hydration: ReportPlanSection,
  sleep: ReportPlanSection,
  itemByIndex: Map<number, ReportAdviceItem>,
  language: "en" | "hi",
): WeekPlan[] {
  const actions = topPriorities.map((p) => `${p.title}: ${p.action}`);
  const priorityTitles = topPriorities.map((p) => p.title);
  const positiveTitles = positiveHabits.slice(0, 3).map((p) => p.title);
  const week1Actions: string[] = [];

  if (actions.length > 0) {
    week1Actions.push(tr(language, `Start your first priority — ${actions[0]}`, `अपनी पहली प्राथमिकता से शुरुआत करें — ${actions[0]}`));
    if (actions[1]) week1Actions.push(tr(language, `Start your second priority — ${actions[1]}`, `अपनी दूसरी प्राथमिकता से शुरुआत करें — ${actions[1]}`));
  } else {
    week1Actions.push(
      tr(
        language,
        `You already follow all 21 healthy habits. Keep your routine steady, starting with ${joinList(positiveTitles, language)}.`,
        `आप पहले से ही सभी 21 स्वस्थ आदतें अपना रहे हैं। अपनी दिनचर्या स्थिर रखें, शुरुआत ${joinList(positiveTitles, language)} से करें।`,
      ),
    );
  }
  week1Actions.push(hydration.actions[0] ?? tr(language, "Start the day with a glass of water and sip between meals.", "दिन की शुरुआत एक गिलास पानी से करें और भोजन के बीच थोड़ा-थोड़ा पिएँ।"));
  week1Actions.push(
    (itemByIndex.get(20)?.healthy ?? false)
      ? tr(language, "Keep your fixed meal times while adding the new changes.", "नए बदलाव जोड़ते हुए भोजन के निश्चित समय बनाए रखें।")
      : tr(language, "Set fixed times for breakfast, lunch and dinner.", "नाश्ते, दोपहर के भोजन और रात के खाने का समय निश्चित करें।"),
  );

  const week2Actions: string[] = [
    tr(language, "Continue the habits you started in Week 1.", "पहले सप्ताह में शुरू की गई आदतें जारी रखें।"),
  ];
  if (actions[2]) week2Actions.push(tr(language, `Add your next priority — ${actions[2]}`, `अगली प्राथमिकता जोड़ें — ${actions[2]}`));
  else if (actions[0]) week2Actions.push(tr(language, `Repeat your key action daily — ${actions[0]}`, `अपनी मुख्य क्रिया रोज़ दोहराएँ — ${actions[0]}`));
  else week2Actions.push(tr(language, `Keep practising your healthy habits: ${joinList(positiveTitles, language)}.`, `अपनी स्वस्थ आदतों का अभ्यास जारी रखें: ${joinList(positiveTitles, language)}।`));
  week2Actions.push(sleep.actions[0] ?? tr(language, "Keep a consistent sleep and wake time.", "सोने और उठने का समय नियमित रखें।"));

  const week3Actions: string[] = [];
  if (actions[3]) week3Actions.push(tr(language, `Add your next priority — ${actions[3]}`, `अगली प्राथमिकता जोड़ें — ${actions[3]}`));
  if (actions[4]) week3Actions.push(tr(language, `Add your next priority — ${actions[4]}`, `अगली प्राथमिकता जोड़ें — ${actions[4]}`));
  if (foodPlan[0]) week3Actions.push(tr(language, `Food focus — ${foodPlan[0]}`, `भोजन पर ध्यान — ${foodPlan[0]}`));
  if (week3Actions.length === 0) {
    week3Actions.push(
      tr(
        language,
        "All priority areas are already covered. Keep your balanced plate and add variety with different seasonal vegetables, fruits, whole grains and pulses.",
        "सभी प्राथमिकता क्षेत्र पहले ही शामिल हैं। संतुलित प्लेट बनाए रखें और अलग-अलग मौसमी सब्ज़ियाँ, फल, साबुत अनाज व दालें लेकर विविधता जोड़ें।",
      ),
    );
  }
  week3Actions.push(
    activity.actions[0] ?? tr(language, "Stay active for 30 minutes daily.", "रोज़ 30 मिनट सक्रिय रहें।"),
  );

  const reviewTitles = joinList(
    priorityTitles.length > 0 ? priorityTitles : positiveTitles,
    language,
  );
  const week4Actions: string[] = [
    tr(
      language,
      `Review your progress on: ${reviewTitles}. Note what has become easier and what still needs attention.`,
      `इन क्षेत्रों में अपनी प्रगति देखें: ${reviewTitles}। नोट करें कि क्या आसान हो गया है और किस पर अभी ध्यान चाहिए।`,
    ),
    tr(
      language,
      `Keep protecting your positive habits${positiveHabits.length > 0 ? `: ${joinList(positiveHabits.slice(0, 4).map((p) => p.title), language)}` : " and add one small healthy habit"}.`,
      `अपनी सकारात्मक आदतें बनाए रखें${positiveHabits.length > 0 ? `: ${joinList(positiveHabits.slice(0, 4).map((p) => p.title), language)}` : " और एक छोटी स्वस्थ आदत जोड़ें"}।`,
    ),
    tr(
      language,
      "After 30 days, repeat the 21-question lifestyle assessment to compare your score and update your plan.",
      "30 दिन बाद 21-प्रश्न वाला जीवनशैली मूल्यांकन दोबारा करें, अपना स्कोर तुलना करें और योजना अपडेट करें।",
    ),
  ];

  return [
    {
      week: 1,
      title: tr(language, "Week 1 — Build the basics", "सप्ताह 1 — बुनियाद मज़बूत करें"),
      focus: tr(language, "Start your top priority areas and set simple daily anchors.", "अपने शीर्ष प्राथमिकता क्षेत्रों से शुरुआत करें और सरल दैनिक आदतें तय करें।"),
      actions: week1Actions,
    },
    {
      week: 2,
      title: tr(language, "Week 2 — Make it consistent", "सप्ताह 2 — निरंतरता बनाएँ"),
      focus: tr(language, "Repeat Week 1 habits and add your next priority.", "पहले सप्ताह की आदतें दोहराएँ और अगली प्राथमिकता जोड़ें।"),
      actions: week2Actions,
    },
    {
      week: 3,
      title: tr(language, "Week 3 — Improve food & lifestyle", "सप्ताह 3 — भोजन और जीवनशैली सुधारें"),
      focus: tr(language, "Build on your food swaps and activity routine.", "भोजन के बदलाव और गतिविधि की दिनचर्या को आगे बढ़ाएँ।"),
      actions: week3Actions,
    },
    {
      week: 4,
      title: tr(language, "Week 4 — Maintain & review", "सप्ताह 4 — बनाए रखें और समीक्षा करें"),
      focus: tr(language, "Protect your progress, review your habits and plan your follow-up.", "अपनी प्रगति बचाएँ, आदतों की समीक्षा करें और फ़ॉलो-अप की योजना बनाएँ।"),
      actions: week4Actions,
    },
  ];
}

export function buildLifestyleReport(input: BuildLifestyleReportInput): LifestyleReport {
  const { answers, language, patient } = input;
  const labels = REPORT_LABELS[language];
  const score = calculateLifestyleScore(answers);
  const itemByIndex = new Map<number, ReportAdviceItem>();

  const allAdvice = answers.map((answer, index) => {
    const item = buildAdviceItem(index, answer, language, labels);
    itemByIndex.set(index, item);
    return item;
  });
  const foodAdvice = allAdvice.slice(0, 14);
  const lifestyleAdvice = allAdvice.slice(14, 21);
  const healthyCount = allAdvice.filter((item) => item.healthy).length;
  const overall = buildOverall(score, healthyCount, language, labels);

  const topPriorities = buildPriorities(foodAdvice, lifestyleAdvice, labels);
  const dailyFoodPlan = buildDailyFoodPlan(foodAdvice, language);

  const activityItem = itemByIndex.get(14);
  const hydrationItem = itemByIndex.get(17);
  const sleepStressItem = itemByIndex.get(18);
  if (!activityItem || !hydrationItem || !sleepStressItem) {
    throw new Error("Lifestyle advice could not be generated for all questions.");
  }
  const activity = buildActivityPlan(activityItem, labels);
  const hydration = buildHydrationPlan(hydrationItem, labels);
  const { sleep, stress } = buildSleepAndStressPlans(sleepStressItem, labels, language);
  const routine = buildRoutine(itemByIndex, language);

  const positiveHabits = buildPositiveHabits(answers, language, labels);
  const thirtyDayPlan = buildThirtyDayPlan(
    topPriorities,
    positiveHabits,
    dailyFoodPlan,
    activity,
    hydration,
    sleep,
    itemByIndex,
    language,
  );

  const dietaryConcerns = foodAdvice.filter((item) => item.needsImprovement).map((item) => item.title);
  const positiveTitles = positiveHabits.map((habit) => habit.title);
  const priorityActions = topPriorities.map((p) => `${p.title}: ${p.action}`);
  const finalSummary = {
    currentAssessment: `${overall.score}/${MAX_LIFESTYLE_SCORE} (${overall.percentage}%) — ${overall.categoryLabel}. ${overall.explanation}`,
    majorDietaryConcerns: joinList(
      dietaryConcerns,
      language,
      tr(language, "No major dietary concerns were identified.", "भोजन से जुड़ी कोई बड़ी चिंता नहीं पाई गई।"),
    ),
    positiveHabits: joinList(
      positiveTitles,
      language,
      tr(language, "No healthy habits were recorded in this assessment yet.", "इस मूल्यांकन में अभी कोई स्वस्थ आदत दर्ज नहीं हुई है।"),
    ),
    priorityImprovements:
      priorityActions.length > 0
        ? priorityActions
        : [
            tr(
              language,
              "All 21 answers are healthy — keep following your current routine, balanced meals, daily activity and regular sleep.",
              "सभी 21 उत्तर स्वस्थ हैं — अपनी वर्तमान दिनचर्या, संतुलित भोजन, दैनिक गतिविधि और नियमित नींद जारी रखें।",
            ),
          ],
    followUp:
      overall.improvementCount > 0
        ? tr(
            language,
            "Follow this plan for 30 days, then repeat the 21-question assessment to review your score and update your next plan. If you have a health condition, are pregnant, take medicines or have persistent symptoms, consult a qualified healthcare professional before making major changes.",
            "इस योजना का 30 दिन तक पालन करें, फिर अपना स्कोर देखने और अगली योजना बनाने के लिए 21-प्रश्न वाला मूल्यांकन दोबारा करें। यदि आपको कोई स्वास्थ्य समस्या है, आप गर्भवती हैं, दवाइयाँ लेते हैं या लगातार लक्षण हैं, तो बड़े बदलाव करने से पहले योग्य स्वास्थ्य पेशेवर से परामर्श करें।",
          )
        : tr(
            language,
            "All answers are currently healthy. Repeat the assessment after 30 days to track your progress and keep your habits strong. For any personal health concern, consult a qualified healthcare professional.",
            "वर्तमान में सभी उत्तर स्वस्थ हैं। अपनी प्रगति देखने और आदतें मज़बूत रखने के लिए 30 दिन बाद मूल्यांकन दोहराएँ। किसी भी व्यक्तिगत स्वास्थ्य चिंता के लिए योग्य स्वास्थ्य पेशेवर से परामर्श करें।",
          ),
  };

  const positiveHabitsIntro =
    positiveHabits.length > 0
      ? tr(
          language,
          `You are already following ${positiveHabits.length} of the 21 healthy lifestyle habits. Keep these strengths going.`,
          `आप पहले से ही 21 में से ${positiveHabits.length} स्वस्थ जीवनशैली आदतें अपना रहे हैं। इन सकारात्मक आदतों को बनाए रखें।`,
        )
      : labels.positiveEmpty;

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
    foodAdvice,
    lifestyleAdvice,
    plan: {
      intro: labels.planIntro,
      topPriorities,
      topPrioritiesEmpty: labels.topPrioritiesEmpty,
      dailyFoodPlan,
      activity,
      hydration,
      sleep,
      stress,
      routine,
    },
    positiveHabits,
    positiveHabitsIntro,
    thirtyDayPlan,
    finalSummary,
    disclaimer: labels.disclaimer,
  };
}
