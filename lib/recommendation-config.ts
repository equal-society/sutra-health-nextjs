import type { Impact, LocalizedList, LocalizedText } from "./report-content/types";

/**
 * Configurable recommendation engine settings.
 *
 * The assessment order is fixed (21 questions, see lifestyle-questions.ts):
 * - Questions 1-7 (index 0-6) are habits to avoid; "No" is healthy.
 * - Questions 8-21 (index 7-20) are habits to adopt; "Yes" is healthy.
 *
 * Only responses that are unhealthy (according to isHealthyAnswer) produce a
 * recommendation. Healthy responses only contribute a short positive habit
 * label and never produce improvement advice.
 */

export type RecommendationCategoryId =
  | "food-choices"
  | "balanced-diet"
  | "physical-activity"
  | "weight-hydration"
  | "sleep-stress"
  | "substance-control"
  | "meal-routine";

export type RecommendationCategoryConfig = {
  id: RecommendationCategoryId;
  title: LocalizedText;
  /** Planning-style action used in the Next Steps section when this category needs improvement. */
  nextStep: LocalizedText;
};

export type RecommendationQuestionConfig = {
  questionIndex: number;
  categoryId: RecommendationCategoryId;
  /** Affirmative label shown only when the patient already follows this healthy habit. */
  positiveLabel: LocalizedText;
  /** Optional overrides so recommendation copy stays configurable without changing the engine. */
  titleOverride?: LocalizedText;
  priorityOverride?: Impact;
  adviceOverride?: LocalizedText;
  actionsOverride?: LocalizedList;
};

export type RecommendationEngineConfig = {
  categories: RecommendationCategoryConfig[];
  questions: RecommendationQuestionConfig[];
};

export function indexRecommendationConfig(
  config: RecommendationEngineConfig = DEFAULT_RECOMMENDATION_CONFIG,
): {
  categoriesById: Map<RecommendationCategoryId, RecommendationCategoryConfig>;
  questionsByIndex: Map<number, RecommendationQuestionConfig>;
} {
  return {
    categoriesById: new Map(config.categories.map((category) => [category.id, category])),
    questionsByIndex: new Map(config.questions.map((question) => [question.questionIndex, question])),
  };
}

export const DEFAULT_RECOMMENDATION_CONFIG: RecommendationEngineConfig = {
  categories: [
    {
      id: "food-choices",
      title: { en: "Food Choices & Nutrition", hi: "भोजन के विकल्प और पोषण" },
      nextStep: {
        en: "Plan your meals and snacks for the week so the recommended food swaps are easy to follow.",
        hi: "सप्ताह के लिए अपने भोजन और स्नैक्स की योजना बनाएँ ताकि सुझाए गए बदलाव आसानी से अपनाए जा सकें।",
      },
    },
    {
      id: "balanced-diet",
      title: { en: "Balanced Daily Diet", hi: "संतुलित दैनिक आहार" },
      nextStep: {
        en: "Build a balanced plate at lunch and dinner with vegetables, whole grains and a protein portion.",
        hi: "दोपहर और रात के भोजन में सब्ज़ियाँ, साबुत अनाज और प्रोटीन वाला संतुलित हिस्सा रखें।",
      },
    },
    {
      id: "physical-activity",
      title: { en: "Physical Activity & Sunlight", hi: "शारीरिक गतिविधि और धूप" },
      nextStep: {
        en: "Schedule your daily movement at a fixed time and add five minutes every few days until you reach 30 minutes.",
        hi: "रोज़ की गतिविधि का एक निश्चित समय तय करें और हर कुछ दिनों में 5 मिनट बढ़ाते हुए 30 मिनट तक पहुँचें।",
      },
    },
    {
      id: "weight-hydration",
      title: { en: "Weight & Hydration", hi: "वजन और पर्याप्त पानी" },
      nextStep: {
        en: "Review your weight and water intake once a week and adjust portions gradually.",
        hi: "हफ्ते में एक बार अपना वजन और पानी की मात्रा देखें और भोजन की मात्रा धीरे-धीरे संतुलित करें।",
      },
    },
    {
      id: "sleep-stress",
      title: { en: "Sleep & Stress Management", hi: "नींद और तनाव प्रबंधन" },
      nextStep: {
        en: "Protect a fixed sleep and wake time and set aside 10 quiet minutes for breathing or relaxation.",
        hi: "सोने और उठने का समय निश्चित रखें और श्वास या विश्राम के लिए रोज़ 10 शांत मिनट निकालें।",
      },
    },
    {
      id: "substance-control",
      title: { en: "Alcohol, Tobacco & Screen Habits", hi: "शराब, तम्बाकू और स्क्रीन की आदतें" },
      nextStep: {
        en: "Tell one trusted person about the habit you are reducing and plan how to handle tempting situations.",
        hi: "जिस आदत को कम कर रहे हैं उसके बारे में एक भरोसेमंद व्यक्ति को बताएँ और कठिन परिस्थितियों से निपटने की योजना बनाएँ।",
      },
    },
    {
      id: "meal-routine",
      title: { en: "Meal Routine & Portion Control", hi: "भोजन का समय और मात्रा" },
      nextStep: {
        en: "Set reminders for three regular meal times and finish dinner 2-3 hours before bed.",
        hi: "तीन नियमित भोजन समय के लिए रिमाइंडर लगाएँ और रात का भोजन सोने से 2-3 घंटे पहले पूरा करें।",
      },
    },
  ],
  questions: [
    {
      questionIndex: 0,
      categoryId: "food-choices",
      positiveLabel: { en: "Avoids deep-fried foods", hi: "तले-भुने खाने से बचते हैं" },
    },
    {
      questionIndex: 1,
      categoryId: "food-choices",
      positiveLabel: {
        en: "Chooses fresh food over packaged food",
        hi: "पैकेज्ड फूड की जगह ताज़ा भोजन चुनते हैं",
      },
    },
    {
      questionIndex: 2,
      categoryId: "food-choices",
      positiveLabel: {
        en: "Limits sweets and confectionery",
        hi: "मिठाइयाँ और कन्फेक्शनरी सीमित रखते हैं",
      },
    },
    {
      questionIndex: 3,
      categoryId: "food-choices",
      positiveLabel: { en: "Avoids carbonated drinks", hi: "कार्बोनेटेड ड्रिंक्स से बचते हैं" },
    },
    {
      questionIndex: 4,
      categoryId: "food-choices",
      positiveLabel: { en: "Keeps tea and coffee minimal", hi: "चाय और कॉफी कम लेते हैं" },
    },
    {
      questionIndex: 5,
      categoryId: "food-choices",
      positiveLabel: {
        en: "Avoids or limits red meat",
        hi: "रेड मीट से बचते हैं या सीमित लेते हैं",
      },
    },
    {
      questionIndex: 6,
      categoryId: "substance-control",
      positiveLabel: { en: "Avoids alcohol", hi: "शराब से दूर रहते हैं" },
      titleOverride: { en: "Alcohol intake", hi: "शराब का सेवन" },
    },
    {
      questionIndex: 7,
      categoryId: "balanced-diet",
      positiveLabel: {
        en: "Eats vegetables and salads regularly",
        hi: "सब्ज़ियाँ और सलाद नियमित लेते हैं",
      },
    },
    {
      questionIndex: 8,
      categoryId: "balanced-diet",
      positiveLabel: { en: "Eats seasonal fruits regularly", hi: "मौसमी फल नियमित खाते हैं" },
    },
    {
      questionIndex: 9,
      categoryId: "balanced-diet",
      positiveLabel: {
        en: "Chooses whole grains and millets",
        hi: "साबुत अनाज और मोटे अनाज चुनते हैं",
      },
    },
    {
      questionIndex: 10,
      categoryId: "balanced-diet",
      positiveLabel: {
        en: "Includes pulses and legumes regularly",
        hi: "दालें और फलियाँ नियमित लेते हैं",
      },
    },
    {
      questionIndex: 11,
      categoryId: "balanced-diet",
      positiveLabel: {
        en: "Includes dairy in moderation",
        hi: "डेयरी संयमित मात्रा में लेते हैं",
      },
    },
    {
      questionIndex: 12,
      categoryId: "balanced-diet",
      positiveLabel: { en: "Cooks with little oil", hi: "कम तेल में पकाते हैं" },
    },
    {
      questionIndex: 13,
      categoryId: "food-choices",
      positiveLabel: {
        en: "Uses natural sweeteners in moderation",
        hi: "प्राकृतिक मिठास संयमित मात्रा में लेते हैं",
      },
      adviceOverride: {
        en: "Use small amounts of natural sweeteners such as jaggery, honey, dates or raisins instead of refined sugar, and keep total sweet intake limited. Whole fruit is the best way to satisfy a sweet craving.",
        hi: "रिफाइंड शुगर की जगह गुड़, शहद, खजूर या किशमिश जैसी प्राकृतिक मिठास की थोड़ी मात्रा लें और कुल मिठाई सीमित रखें। मीठे की इच्छा शांत करने का सबसे अच्छा तरीका साबुत फल है।",
      },
      actionsOverride: {
        en: [
          "Choose whole fruit when you crave something sweet",
          "If you sweeten food or drinks, use a small amount of jaggery, honey or dates instead of refined sugar",
          "Avoid keeping sweets, desserts and sugary drinks at home",
        ],
        hi: [
          "मीठे की इच्छा होने पर साबुत फल चुनें",
          "भोजन या पेय मीठे करने हों तो रिफाइंड शुगर की जगह थोड़ी मात्रा में गुड़, शहद या खजूर लें",
          "मिठाइयाँ, डेज़र्ट और मीठे पेय घर में जमा न रखें",
        ],
      },
    },
    {
      questionIndex: 14,
      categoryId: "physical-activity",
      positiveLabel: {
        en: "Stays active for 30 minutes daily",
        hi: "रोज़ 30 मिनट सक्रिय रहते हैं",
      },
    },
    {
      questionIndex: 15,
      categoryId: "physical-activity",
      positiveLabel: { en: "Gets daily sun exposure", hi: "रोज़ धूप लेते हैं" },
    },
    {
      questionIndex: 16,
      categoryId: "weight-hydration",
      positiveLabel: {
        en: "Maintains a healthy weight for height",
        hi: "अपनी लंबाई के अनुसार स्वस्थ वजन बनाए रखते हैं",
      },
      titleOverride: { en: "Healthy weight for your height", hi: "लंबाई के अनुसार स्वस्थ वजन" },
    },
    {
      questionIndex: 17,
      categoryId: "weight-hydration",
      positiveLabel: { en: "Drinks adequate water", hi: "पर्याप्त पानी पीते हैं" },
    },
    {
      questionIndex: 18,
      categoryId: "sleep-stress",
      positiveLabel: {
        en: "Manages stress and sleeps well",
        hi: "तनाव संभालते हैं और पर्याप्त नींद लेते हैं",
      },
    },
    {
      questionIndex: 19,
      categoryId: "substance-control",
      positiveLabel: {
        en: "Avoids tobacco, alcohol and excess screen time",
        hi: "तम्बाकू, शराब और अधिक स्क्रीन से बचते हैं",
      },
    },
    {
      questionIndex: 20,
      categoryId: "meal-routine",
      positiveLabel: {
        en: "Keeps fixed meal times and avoids overeating",
        hi: "भोजन का समय निश्चित रखते हैं और अधिक खाने से बचते हैं",
      },
    },
  ],
};
