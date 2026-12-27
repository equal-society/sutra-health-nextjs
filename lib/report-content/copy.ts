import type { ReportLanguage } from "./types";

export type ReportLabels = {
  reportTitle: string;
  patientInformation: string;
  patientName: string;
  age: string;
  gender: string;
  assessmentDate: string;
  patientId: string;
  totalScore: string;
  scoreOutOf: string;
  healthHeading: string;
  healthEmpty: string;
  summaryHeading: string;
  avoidHeading: string;
  consumeHeading: string;
  followHeading: string;
  avoidItemsHeading: string;
  adviceLabel: string;
  groupScoreLabel: string;
  followUpHeading: string;
  resourcesHeading: string;
  disclaimerHeading: string;
  disclaimer: string;
  categoryPoor: string;
  categoryAverage: string;
  categoryGood: string;
  bandPoor: string;
  bandAverage: string;
  bandGood: string;
};

const EN: ReportLabels = {
  reportTitle: "PERSONALIZED HEALTH & LIFESTYLE ASSESSMENT REPORT",
  patientInformation: "Patient Information",
  patientName: "Patient Name",
  age: "Age",
  gender: "Gender",
  assessmentDate: "Assessment Date",
  patientId: "Patient ID",
  totalScore: "Overall Score",
  scoreOutOf: "out of 21",
  healthHeading: "Vitals",
  healthEmpty: "No vitals or health details were recorded in this assessment.",
  summaryHeading: "Lifestyle Assessment Summary",
  avoidHeading: "Avoid",
  consumeHeading: "Consume more of",
  followHeading: "Follow these healthy practices",
  avoidItemsHeading: "Avoid items",
  adviceLabel: "Advice",
  groupScoreLabel: "Score",
  followUpHeading: "Follow-up Yoga Sequence",
  resourcesHeading: "Appointment & Contact Details",
  disclaimerHeading: "Important Note & Disclaimer",
  disclaimer:
    "This report is a lifestyle assessment prepared for education and self-reflection. It is not a medical diagnosis, and it does not replace advice from a qualified healthcare professional. If you have a health condition, are pregnant, take medicines, or have persistent symptoms, consult a qualified healthcare professional before changing your diet, exercise or lifestyle routine.",
  categoryPoor: "POOR",
  categoryAverage: "AVERAGE",
  categoryGood: "GOOD",
  bandPoor: "Poor",
  bandAverage: "Average",
  bandGood: "Good",
};

const HI: ReportLabels = {
  reportTitle: "व्यक्तिगत स्वास्थ्य और जीवनशैली मूल्यांकन रिपोर्ट",
  patientInformation: "रोगी की जानकारी",
  patientName: "रोगी का नाम",
  age: "आयु",
  gender: "लिंग",
  assessmentDate: "मूल्यांकन की तारीख",
  patientId: "रोगी आईडी",
  totalScore: "कुल स्कोर",
  scoreOutOf: "21 में से",
  healthHeading: "मुख्य स्वास्थ्य माप",
  healthEmpty: "इस मूल्यांकन में कोई मुख्य स्वास्थ्य माप या स्वास्थ्य विवरण दर्ज नहीं किया गया।",
  summaryHeading: "जीवनशैली मूल्यांकन सारांश",
  avoidHeading: "परहेज़ करें",
  consumeHeading: "अधिक सेवन करें",
  followHeading: "इन स्वस्थ आदतों का पालन करें",
  avoidItemsHeading: "परहेज़ करने योग्य चीज़ें",
  adviceLabel: "सलाह",
  groupScoreLabel: "स्कोर",
  followUpHeading: "फॉलो-अप योग अनुक्रम",
  resourcesHeading: "अपॉइंटमेंट और संपर्क विवरण",
  disclaimerHeading: "महत्वपूर्ण सूचना और अस्वीकरण",
  disclaimer:
    "यह रिपोर्ट शिक्षा और आत्म-चिंतन के लिए तैयार किया गया जीवनशैली मूल्यांकन है। यह चिकित्सा निदान नहीं है और किसी योग्य स्वास्थ्य पेशेवर की सलाह का विकल्प नहीं है। यदि आपको कोई स्वास्थ्य समस्या है, आप गर्भवती हैं, दवाइयाँ लेते हैं या लगातार लक्षण हैं, तो अपने आहार, व्यायाम या जीवनशैली में बदलाव से पहले योग्य स्वास्थ्य पेशेवर से परामर्श करें।",
  categoryPoor: "POOR",
  categoryAverage: "AVERAGE",
  categoryGood: "GOOD",
  bandPoor: "खराब",
  bandAverage: "औसत",
  bandGood: "अच्छा",
};

export const REPORT_LABELS: Record<ReportLanguage, ReportLabels> = {
  en: EN,
  hi: HI,
};
