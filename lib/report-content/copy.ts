import type { ReportLanguage } from "./types";

export type ReportLabels = {
  reportTitle: string;
  reportSubtitle: string;
  patientInformation: string;
  patientName: string;
  age: string;
  gender: string;
  assessmentDate: string;
  assessmentId: string;
  patientId: string;
  overallHeading: string;
  totalScore: string;
  percentage: string;
  category: string;
  scoreOutOf: string;
  scalePoor: string;
  scaleAverage: string;
  scaleGood: string;
  healthyHabitsCount: string;
  improvementAreasCount: string;
  foodHeading: string;
  foodIntro: string;
  lifestyleHeading: string;
  lifestyleIntro: string;
  question: string;
  yourAnswer: string;
  status: string;
  needsImprovement: string;
  healthyHabit: string;
  habitAssessment: string;
  currentHabit: string;
  dietaryAdvice: string;
  practicalAdvice: string;
  healthierAlternatives: string;
  dailyActions: string;
  benefitImprove: string;
  benefitMaintain: string;
  whyItMatters: string;
  planHeading: string;
  planIntro: string;
  topPriorities: string;
  topPrioritiesEmpty: string;
  dailyFoodPlan: string;
  activityTitle: string;
  hydrationTitle: string;
  sleepTitle: string;
  stressTitle: string;
  routineTitle: string;
  routineTime: string;
  positiveHeading: string;
  positiveEmpty: string;
  thirtyDayHeading: string;
  thirtyDayIntro: string;
  summaryHeading: string;
  summaryCurrent: string;
  summaryDietary: string;
  summaryPositive: string;
  summaryPriority: string;
  summaryFollowUp: string;
  disclaimerHeading: string;
  disclaimer: string;
  yes: string;
  no: string;
  priorityHigh: string;
  priorityModerate: string;
  categoryPoor: string;
  categoryAverage: string;
  categoryGood: string;
  patientSignature: string;
  reportPreparedBy: string;
};

const EN: ReportLabels = {
  reportTitle: "Personalized Health & Lifestyle Report",
  reportSubtitle: "21-Point Lifestyle Assessment",
  patientInformation: "Patient Information",
  patientName: "Patient Name",
  age: "Age",
  gender: "Gender",
  assessmentDate: "Assessment Date",
  assessmentId: "Assessment ID",
  patientId: "Patient ID",
  overallHeading: "Overall Health Assessment",
  totalScore: "Total Score",
  percentage: "Percentage",
  category: "Category",
  scoreOutOf: "out of 21",
  scalePoor: "POOR (0-7)",
  scaleAverage: "AVERAGE (8-14)",
  scaleGood: "GOOD (15-21)",
  healthyHabitsCount: "Healthy habits followed",
  improvementAreasCount: "Areas needing improvement",
  foodHeading: "Detailed Food & Nutrition Advice",
  foodIntro: "A review of all 14 food-related parameters from your assessment, with practical advice and healthier alternatives.",
  lifestyleHeading: "Detailed Lifestyle & Wellness Advice",
  lifestyleIntro: "A review of all 7 lifestyle and wellness parameters, with practical daily actions.",
  question: "Question",
  yourAnswer: "Your Answer",
  status: "Status",
  needsImprovement: "Needs improvement",
  healthyHabit: "Healthy habit",
  habitAssessment: "Habit assessment",
  currentHabit: "Current habit",
  dietaryAdvice: "Dietary advice",
  practicalAdvice: "Practical advice",
  healthierAlternatives: "Healthier alternatives",
  dailyActions: "Daily actions",
  benefitImprove: "Benefit of improving this habit",
  benefitMaintain: "Benefit of maintaining this habit",
  whyItMatters: "Why it matters",
  planHeading: "Personalized Improvement Plan",
  planIntro: "Prioritized according to your answers, followed by practical daily recommendations.",
  topPriorities: "Top 5 Priority Areas Requiring Attention",
  topPrioritiesEmpty: "All 21 answers reflect healthy habits. No priority concerns were identified. Focus on maintaining your routine and review again after 30 days.",
  dailyFoodPlan: "Daily Food Improvement Plan",
  activityTitle: "Physical Activity Recommendations",
  hydrationTitle: "Hydration Recommendations",
  sleepTitle: "Sleep Improvement Plan",
  stressTitle: "Stress Management Recommendations",
  routineTitle: "Your Practical Daily Routine",
  routineTime: "Time",
  positiveHeading: "Positive Health Habits You Already Follow",
  positiveEmpty: "No healthy habits were recorded in this assessment. That is okay: choose one small action from your priority areas and start today. It will become your first healthy habit.",
  thirtyDayHeading: "Your 30-Day Improvement Plan",
  thirtyDayIntro: "A week-by-week plan built around your assessment answers. Move at a comfortable pace and review your progress each week.",
  summaryHeading: "Final Health Summary",
  summaryCurrent: "Current lifestyle assessment",
  summaryDietary: "Major dietary concerns",
  summaryPositive: "Positive habits",
  summaryPriority: "Most important improvements",
  summaryFollowUp: "Recommended follow-up",
  disclaimerHeading: "Important Note & Disclaimer",
  disclaimer:
    "This report is a lifestyle assessment prepared for education and self-reflection. It is not a medical diagnosis, and it does not replace advice from a qualified healthcare professional. If you have a health condition, are pregnant, take medicines, or have persistent symptoms, consult a qualified healthcare professional before changing your diet, exercise or lifestyle routine.",
  yes: "Yes",
  no: "No",
  priorityHigh: "High priority",
  priorityModerate: "Moderate priority",
  categoryPoor: "POOR",
  categoryAverage: "AVERAGE",
  categoryGood: "GOOD",
  patientSignature: "Patient",
  reportPreparedBy: "Prepared by Sutra Health",
};

const HI: ReportLabels = {
  reportTitle: "व्यक्तिगत स्वास्थ्य और जीवनशैली रिपोर्ट",
  reportSubtitle: "21-अंकीय जीवनशैली मूल्यांकन",
  patientInformation: "रोगी की जानकारी",
  patientName: "रोगी का नाम",
  age: "आयु",
  gender: "लिंग",
  assessmentDate: "मूल्यांकन की तारीख",
  assessmentId: "मूल्यांकन आईडी",
  patientId: "रोगी आईडी",
  overallHeading: "समग्र स्वास्थ्य मूल्यांकन",
  totalScore: "कुल स्कोर",
  percentage: "प्रतिशत",
  category: "श्रेणी",
  scoreOutOf: "21 में से",
  scalePoor: "POOR (0-7)",
  scaleAverage: "AVERAGE (8-14)",
  scaleGood: "GOOD (15-21)",
  healthyHabitsCount: "स्वस्थ आदतें अपनाई गईं",
  improvementAreasCount: "सुधार की ज़रूरत वाले क्षेत्र",
  foodHeading: "विस्तृत भोजन और पोषण सलाह",
  foodIntro: "आपके मूल्यांकन के सभी 14 भोजन-संबंधी पैरामीटर की समीक्षा, व्यावहारिक सलाह और स्वस्थ विकल्पों के साथ।",
  lifestyleHeading: "विस्तृत जीवनशैली और स्वास्थ्य सलाह",
  lifestyleIntro: "सभी 7 जीवनशैली और स्वास्थ्य पैरामीटर की समीक्षा, दैनिक व्यावहारिक कार्यों के साथ।",
  question: "प्रश्न",
  yourAnswer: "आपका उत्तर",
  status: "स्थिति",
  needsImprovement: "सुधार की ज़रूरत",
  healthyHabit: "स्वस्थ आदत",
  habitAssessment: "आदत का आकलन",
  currentHabit: "वर्तमान आदत",
  dietaryAdvice: "आहार संबंधी सलाह",
  practicalAdvice: "व्यावहारिक सलाह",
  healthierAlternatives: "स्वस्थ विकल्प",
  dailyActions: "दैनिक कार्य",
  benefitImprove: "इस आदत में सुधार का लाभ",
  benefitMaintain: "इस आदत को बनाए रखने का लाभ",
  whyItMatters: "यह क्यों महत्वपूर्ण है",
  planHeading: "व्यक्तिगत सुधार योजना",
  planIntro: "आपके उत्तरों के अनुसार प्राथमिकता तय की गई है, इसके बाद व्यावहारिक दैनिक सुझाव दिए गए हैं।",
  topPriorities: "ध्यान देने योग्य शीर्ष 5 प्राथमिक क्षेत्र",
  topPrioritiesEmpty: "सभी 21 उत्तर स्वस्थ आदतों को दर्शाते हैं। कोई प्राथमिक चिंता नहीं पाई गई। अपनी दिनचर्या बनाए रखें और 30 दिन बाद फिर से मूल्यांकन करें।",
  dailyFoodPlan: "दैनिक भोजन सुधार योजना",
  activityTitle: "शारीरिक गतिविधि की सिफारिशें",
  hydrationTitle: "पानी पीने की सिफारिशें",
  sleepTitle: "नींद सुधार योजना",
  stressTitle: "तनाव प्रबंधन की सिफारिशें",
  routineTitle: "आपकी व्यावहारिक दिनचर्या",
  routineTime: "समय",
  positiveHeading: "आपकी सकारात्मक स्वास्थ्य आदतें",
  positiveEmpty: "इस मूल्यांकन में कोई स्वस्थ आदत दर्ज नहीं हुई। कोई बात नहीं: अपने प्राथमिक क्षेत्रों में से एक छोटा कदम चुनें और आज से शुरुआत करें। यही आपकी पहली स्वस्थ आदत बनेगी।",
  thirtyDayHeading: "आपकी 30-दिन की सुधार योजना",
  thirtyDayIntro: "आपके मूल्यांकन उत्तरों के आधार पर सप्ताह-दर-सप्ताह योजना। आरामदायक गति से आगे बढ़ें और हर सप्ताह अपनी प्रगति देखें।",
  summaryHeading: "अंतिम स्वास्थ्य सारांश",
  summaryCurrent: "वर्तमान जीवनशैली मूल्यांकन",
  summaryDietary: "मुख्य आहार संबंधी चिंताएँ",
  summaryPositive: "सकारात्मक आदतें",
  summaryPriority: "सबसे महत्वपूर्ण सुधार",
  summaryFollowUp: "अनुशंसित फ़ॉलो-अप",
  disclaimerHeading: "महत्वपूर्ण सूचना और अस्वीकरण",
  disclaimer:
    "यह रिपोर्ट शिक्षा और आत्म-चिंतन के लिए तैयार किया गया जीवनशैली मूल्यांकन है। यह चिकित्सा निदान नहीं है और किसी योग्य स्वास्थ्य पेशेवर की सलाह का विकल्प नहीं है। यदि आपको कोई स्वास्थ्य समस्या है, आप गर्भवती हैं, दवाइयाँ लेते हैं या लगातार लक्षण हैं, तो अपने आहार, व्यायाम या जीवनशैली में बदलाव से पहले योग्य स्वास्थ्य पेशेवर से परामर्श करें।",
  yes: "हाँ",
  no: "नहीं",
  priorityHigh: "उच्च प्राथमिकता",
  priorityModerate: "मध्यम प्राथमिकता",
  categoryPoor: "POOR",
  categoryAverage: "AVERAGE",
  categoryGood: "GOOD",
  patientSignature: "रोगी",
  reportPreparedBy: "Sutra Health द्वारा तैयार",
};

export const REPORT_LABELS: Record<ReportLanguage, ReportLabels> = {
  en: EN,
  hi: HI,
};
