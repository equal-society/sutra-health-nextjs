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
  healthHeading: string;
  healthEmpty: string;
  summaryHeading: string;
  statusLabel: string;
  adviceHeading: string;
  adviceEmpty: string;
  positiveHeading: string;
  positiveEmpty: string;
  nextStepsHeading: string;
  nextStepsAllHealthy: string;
  resourcesHeading: string;
  disclaimerHeading: string;
  disclaimer: string;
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
  healthHeading: "Health Assessment",
  healthEmpty: "No health measurements or medical history were recorded in this assessment.",
  summaryHeading: "Lifestyle Assessment Summary",
  statusLabel: "Wellness status",
  adviceHeading: "Basic Health Advice",
  adviceEmpty: "You are doing good. No unhealthy habits were found.",
  positiveHeading: "Positive Health Habits",
  positiveEmpty: "No healthy habits were recorded in this assessment yet.",
  nextStepsHeading: "Next Steps",
  nextStepsAllHealthy:
    "You are doing good. Keep up your healthy routine and repeat this assessment after 30 days.",
  resourcesHeading: "Useful Links & Contact",
  disclaimerHeading: "Important Note & Disclaimer",
  disclaimer:
    "This report is a lifestyle assessment prepared for education and self-reflection. It is not a medical diagnosis, and it does not replace advice from a qualified healthcare professional. If you have a health condition, are pregnant, take medicines, or have persistent symptoms, consult a qualified healthcare professional before changing your diet, exercise or lifestyle routine.",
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
  healthHeading: "स्वास्थ्य मूल्यांकन",
  healthEmpty: "इस मूल्यांकन में कोई स्वास्थ्य माप या चिकित्सा इतिहास दर्ज नहीं किया गया।",
  summaryHeading: "जीवनशैली मूल्यांकन सारांश",
  statusLabel: "स्वास्थ्य स्थिति",
  adviceHeading: "बुनियादी स्वास्थ्य सलाह",
  adviceEmpty: "आप अच्छा कर रहे हैं। कोई अस्वस्थ आदत नहीं पाई गई।",
  positiveHeading: "सकारात्मक स्वास्थ्य आदतें",
  positiveEmpty: "इस मूल्यांकन में अभी कोई स्वस्थ आदत दर्ज नहीं हुई है।",
  nextStepsHeading: "आगे के कदम",
  nextStepsAllHealthy:
    "आप अच्छा कर रहे हैं। अपनी स्वस्थ दिनचर्या जारी रखें और 30 दिन बाद यह मूल्यांकन दोबारा करें।",
  resourcesHeading: "उपयोगी लिंक और संपर्क",
  disclaimerHeading: "महत्वपूर्ण सूचना और अस्वीकरण",
  disclaimer:
    "यह रिपोर्ट शिक्षा और आत्म-चिंतन के लिए तैयार किया गया जीवनशैली मूल्यांकन है। यह चिकित्सा निदान नहीं है और किसी योग्य स्वास्थ्य पेशेवर की सलाह का विकल्प नहीं है। यदि आपको कोई स्वास्थ्य समस्या है, आप गर्भवती हैं, दवाइयाँ लेते हैं या लगातार लक्षण हैं, तो अपने आहार, व्यायाम या जीवनशैली में बदलाव से पहले योग्य स्वास्थ्य पेशेवर से परामर्श करें।",
  categoryPoor: "POOR",
  categoryAverage: "AVERAGE",
  categoryGood: "GOOD",
  reportPreparedBy: "Sutra Health द्वारा तैयार",
};

export const REPORT_LABELS: Record<ReportLanguage, ReportLabels> = {
  en: EN,
  hi: HI,
};
