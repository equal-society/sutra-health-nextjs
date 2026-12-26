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
  totalScore: string;
  category: string;
  scoreOutOf: string;
  scalePoor: string;
  scaleAverage: string;
  scaleGood: string;
  healthyHabitsCount: string;
  improvementAreasCount: string;
  summaryHeading: string;
  statusLabel: string;
  focusAreasLabel: string;
  recommendationsHeading: string;
  recommendationsEmpty: string;
  actionsLabel: string;
  positiveHeading: string;
  positiveEmpty: string;
  nextStepsHeading: string;
  nextStepsFollowUp: string;
  nextStepsAllHealthy: string;
  disclaimerHeading: string;
  disclaimer: string;
  priorityHigh: string;
  priorityModerate: string;
  categoryPoor: string;
  categoryAverage: string;
  categoryGood: string;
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
  totalScore: "Overall Score",
  category: "Category",
  scoreOutOf: "out of 21",
  scalePoor: "POOR (0-7)",
  scaleAverage: "AVERAGE (8-14)",
  scaleGood: "GOOD (15-21)",
  healthyHabitsCount: "Healthy habits followed",
  improvementAreasCount: "Areas needing improvement",
  summaryHeading: "Health Assessment Summary",
  statusLabel: "Wellness status",
  focusAreasLabel: "Focus areas",
  recommendationsHeading: "Personalised Recommendations",
  recommendationsEmpty:
    "No improvement areas were identified. All assessed habits are currently healthy.",
  actionsLabel: "Action steps",
  positiveHeading: "Positive Health Habits",
  positiveEmpty: "No healthy habits were recorded in this assessment yet.",
  nextStepsHeading: "Next Steps",
  nextStepsFollowUp: "Follow-up recommendation",
  nextStepsAllHealthy:
    "All assessed habits are healthy. Keep up your current routine and repeat the assessment after 30 days.",
  disclaimerHeading: "Important Note & Disclaimer",
  disclaimer:
    "This report is a lifestyle assessment prepared for education and self-reflection. It is not a medical diagnosis, and it does not replace advice from a qualified healthcare professional. If you have a health condition, are pregnant, take medicines, or have persistent symptoms, consult a qualified healthcare professional before changing your diet, exercise or lifestyle routine.",
  priorityHigh: "High priority",
  priorityModerate: "Moderate priority",
  categoryPoor: "POOR",
  categoryAverage: "AVERAGE",
  categoryGood: "GOOD",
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
  totalScore: "कुल स्कोर",
  category: "श्रेणी",
  scoreOutOf: "21 में से",
  scalePoor: "POOR (0-7)",
  scaleAverage: "AVERAGE (8-14)",
  scaleGood: "GOOD (15-21)",
  healthyHabitsCount: "स्वस्थ आदतें अपनाई गईं",
  improvementAreasCount: "सुधार की ज़रूरत वाले क्षेत्र",
  summaryHeading: "स्वास्थ्य मूल्यांकन सारांश",
  statusLabel: "स्वास्थ्य स्थिति",
  focusAreasLabel: "ध्यान देने वाले क्षेत्र",
  recommendationsHeading: "व्यक्तिगत सिफारिशें",
  recommendationsEmpty:
    "सुधार के लिए कोई क्षेत्र नहीं पाया गया। वर्तमान में सभी आकलित आदतें स्वस्थ हैं।",
  actionsLabel: "करने योग्य कदम",
  positiveHeading: "सकारात्मक स्वास्थ्य आदतें",
  positiveEmpty: "इस मूल्यांकन में अभी कोई स्वस्थ आदत दर्ज नहीं हुई है।",
  nextStepsHeading: "आगे के कदम",
  nextStepsFollowUp: "फ़ॉलो-अप सिफारिश",
  nextStepsAllHealthy:
    "सभी आकलित आदतें स्वस्थ हैं। अपनी वर्तमान दिनचर्या जारी रखें और 30 दिन बाद मूल्यांकन दोहराएँ।",
  disclaimerHeading: "महत्वपूर्ण सूचना और अस्वीकरण",
  disclaimer:
    "यह रिपोर्ट शिक्षा और आत्म-चिंतन के लिए तैयार किया गया जीवनशैली मूल्यांकन है। यह चिकित्सा निदान नहीं है और किसी योग्य स्वास्थ्य पेशेवर की सलाह का विकल्प नहीं है। यदि आपको कोई स्वास्थ्य समस्या है, आप गर्भवती हैं, दवाइयाँ लेते हैं या लगातार लक्षण हैं, तो अपने आहार, व्यायाम या जीवनशैली में बदलाव से पहले योग्य स्वास्थ्य पेशेवर से परामर्श करें।",
  priorityHigh: "उच्च प्राथमिकता",
  priorityModerate: "मध्यम प्राथमिकता",
  categoryPoor: "POOR",
  categoryAverage: "AVERAGE",
  categoryGood: "GOOD",
  reportPreparedBy: "Sutra Health द्वारा तैयार",
};

export const REPORT_LABELS: Record<ReportLanguage, ReportLabels> = {
  en: EN,
  hi: HI,
};
