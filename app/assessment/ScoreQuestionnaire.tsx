"use client";

import Container from "@/components/shared/Container";
import LifestyleReportView from "@/components/assessment/LifestyleReportView";
import { getErrorMessage } from "@/lib/errors";
import Link from "next/link";
import {
  calculateLifestyleScore,
  getScoreBand,
  getWelcomeMessage,
  getWelcomeTitle,
  type LifestyleReport,
  type ReportLanguage,
  type YesNo,
} from "@/lib/lifestyle-report";
import {
  downloadLifestyleReportPdf,
  printLifestyleReport,
} from "@/lib/lifestyle-report-pdf";
import { LIFESTYLE_QUESTIONS } from "@/lib/lifestyle-questions";
import { CheckCircle2, Download, FileText, Languages, MessageCircle, Printer } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

const WHATSAPP_NUMBER = "919013103676";
const LANGUAGE_STORAGE_KEY = "sutra-assessment-language";

type Language = ReportLanguage;

function getStoredLanguage(): Language {
  if (typeof window === "undefined") return "en";
  const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  return saved === "hi" || saved === "en" ? saved : "en";
}

function getServerLanguage(): Language {
  return "en";
}

function subscribeToLanguage(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  return () => window.removeEventListener("storage", onStoreChange);
}

function setStoredLanguage(language: Language) {
  window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  window.dispatchEvent(new Event("storage"));
}

/* Manual Hindi translations — no external translation service is used. */
const HI: Record<string, string> = {
  "Health screening & lifestyle assessment": "स्वास्थ्य जाँच और जीवनशैली मूल्यांकन",
  "Your Health Report, made simple": "आपकी स्वास्थ्य रिपोर्ट, अब आसान",
  "Fill in your details, answer 21 quick lifestyle questions, and get a complete health report you can save and share on WhatsApp.": "अपना विवरण भरें, 21 जीवनशैली के प्रश्नों के उत्तर दें, और एक पूर्ण स्वास्थ्य रिपोर्ट पाएँ जिसे आप सहेजकर WhatsApp पर साझा कर सकते हैं।",
  Start: "शुरू करें",
  "Personal details": "व्यक्तिगत विवरण",
  "Health measurements": "स्वास्थ्य माप",
  "Lifestyle assessment": "जीवनशैली मूल्यांकन",
  "Review & save": "समीक्षा और सहेजें",
  "Step {n}": "चरण {n}",
  "Step {n} of 4": "चरण {n} / 4",
  "We use this to create your Patient ID and health report. Your details are kept private.": "हम इसका उपयोग आपका रोगी आईडी और स्वास्थ्य रिपोर्ट बनाने के लिए करते हैं। आपका विवरण निजी रखा जाता है।",
  "Name *": "नाम *",
  "Your name": "आपका नाम",
  "Mobile number *": "मोबाइल नंबर *",
  "e.g. 9876543210": "उदा. 9876543210",
  "Age *": "आयु *",
  Years: "वर्ष",
  "Gender *": "लिंग *",
  "Select gender": "लिंग चुनें",
  Female: "महिला",
  Male: "पुरुष",
  "Enter what you know. All fields here are optional, but more details make a better report. BMI is calculated automatically.": "जो आप जानते हैं दर्ज करें। यहाँ सभी फ़ील्ड वैकल्पिक हैं, लेकिन अधिक विवरण बेहतर रिपोर्ट बनाता है। BMI स्वतः गणना किया जाता है।",
  "Systolic BP (mmHg)": "सिस्टोलिक BP (mmHg)",
  "e.g. 120": "उदा. 120",
  "Diastolic BP (mmHg)": "डायस्टोलिक BP (mmHg)",
  "e.g. 80": "उदा. 80",
  "Heart rate (BPM)": "हृदय गति (BPM)",
  "e.g. 72": "उदा. 72",
  "Weight (kg)": "वज़न (किग्रा)",
  "e.g. 65": "उदा. 65",
  "Height (cm)": "ऊँचाई (सेमी)",
  "e.g. 170": "उदा. 170",
  "BMI (auto-calculated)": "BMI (स्वतः गणना)",
  "BP: {category}": "BP: {category}",
  "Pulse: {category}": "नाड़ी: {category}",
  "BMI: {category}": "BMI: {category}",
  "Lifestyle assessment (21 questions)": "जीवनशैली मूल्यांकन (21 प्रश्न)",
  "Choose Yes or No based on your usual routine. Do you consume/ practice?": "अपनी सामान्य दिनचर्या के आधार पर हाँ या नहीं चुनें। क्या आप इसे खाते/पीते या अभ्यास करते हैं?",
  "Overall lifestyle score": "कुल जीवनशैली स्कोर",
  "Welcome to a healthier you!": "एक स्वस्थ आप की ओर स्वागत है!",
  "Small, steady steps make the biggest difference. We are glad you took this first step — keep going, and our team is here to support you whenever you are ready.": "छोटे, निरंतर कदम सबसे बड़ा अंतर लाते हैं। हमें खुशी है कि आपने यह पहला कदम उठाया — आगे बढ़ते रहें, और जब भी आप तैयार हों हमारी टीम आपके साथ है।",
  "Book a consultation": "परामर्श बुक करें",
  "Question {n}": "प्रश्न {n}",
  Yes: "हाँ",
  No: "नहीं",
  "Review & save your report": "अपनी रिपोर्ट की समीक्षा करें और सहेजें",
  "Check your details. When you save, a Patient ID and a text health report will be generated.": "अपना विवरण जाँचें। सहेजने पर रोगी आईडी और टेक्स्ट स्वास्थ्य रिपोर्ट तैयार की जाएगी।",
  Name: "नाम",
  Mobile: "मोबाइल",
  "Age / Gender": "आयु / लिंग",
  "Blood pressure": "रक्तचाप",
  "Heart rate": "हृदय गति",
  "Weight / Height": "वज़न / ऊँचाई",
  BMI: "BMI",
  "Lifestyle score": "जीवनशैली स्कोर",
  "Consent (required)": "सहमति (आवश्यक)",
  "I confirm the information I provided is accurate to the best of my knowledge, and I consent to Sutra Health storing it for health screening and follow-up.": "मैं पुष्टि करता/करती हूँ कि मेरे द्वारा दी गई जानकारी मेरी जानकारी के अनुसार सही है, और मैं स्वास्थ्य जाँच तथा फ़ॉलो-अप के लिए इसे Sutra Health द्वारा संग्रहीत करने की सहमति देता/देती हूँ।",
  "This report is for health screening support. It is not a medical diagnosis.": "यह रिपोर्ट स्वास्थ्य जाँच के लिए सहायता है। यह चिकित्सा निदान नहीं है।",
  Back: "वापस",
  Continue: "आगे बढ़ें",
  "Saving report...": "रिपोर्ट सहेजी जा रही है...",
  "Save & generate report": "सहेजें और रिपोर्ट तैयार करें",
  "Registration successful": "पंजीकरण सफल",
  "Your health report is ready": "आपकी स्वास्थ्य रिपोर्ट तैयार है",
  "Your details were saved securely. You can share the report on WhatsApp or copy it.": "आपका विवरण सुरक्षित रूप से सहेजा गया है। आप रिपोर्ट WhatsApp पर साझा कर सकते हैं या कॉपी कर सकते हैं।",
  "Patient ID": "रोगी आईडी",
  "Complete health report": "पूर्ण स्वास्थ्य रिपोर्ट",
  "Health report text": "स्वास्थ्य रिपोर्ट टेक्स्ट",
  "Review the message before sending. WhatsApp will open the Sutra Health chat with this report pre-filled — you must press Send yourself.": "भेजने से पहले संदेश की समीक्षा करें। WhatsApp, Sutra Health चैट को यह रिपोर्ट पहले से भरी हुई खोलेगा — आपको स्वयं 'भेजें' दबाना होगा।",
  "Share on WhatsApp": "WhatsApp पर साझा करें",
  Copied: "कॉपी हो गया",
  "Copy report": "रिपोर्ट कॉपी करें",
  "Edit details": "विवरण संपादित करें",
  Privacy: "गोपनीयता",
  "No public report link is created. The report is shared only when you choose to download, print, send it to your WhatsApp number or share it as text.": "कोई सार्वजनिक रिपोर्ट लिंक नहीं बनाया जाता। रिपोर्ट केवल तब साझा की जाती है जब आप उसे डाउनलोड, प्रिंट, अपने WhatsApp नंबर पर भेजना या टेक्स्ट के रूप में साझा करना चुनते हैं।",
  "Send to my WhatsApp": "मेरे WhatsApp पर भेजें",
  "Sending on WhatsApp...": "WhatsApp पर भेजा जा रहा है...",
  "Your report has been sent to your WhatsApp number ({parts} message(s)).": "आपकी रिपोर्ट आपके WhatsApp नंबर पर भेज दी गई है ({parts} संदेश)।",
  "Could not send the report on WhatsApp. Please try again.": "WhatsApp पर रिपोर्ट भेजी नहीं जा सकी। कृपया पुनः प्रयास करें।",
  "WhatsApp sending is not available right now. Please use Share on WhatsApp or Copy report instead.": "WhatsApp भेजना अभी उपलब्ध नहीं है। कृपया इसके बजाय WhatsApp पर साझा करें या रिपोर्ट कॉपी करें।",
  "This tool is for health screening and self-reflection. It is not a diagnosis or medical advice.": "यह उपकरण स्वास्थ्य जाँच और आत्म-चिंतन के लिए है। यह निदान या चिकित्सा सलाह नहीं है।",
  "Name is required.": "नाम आवश्यक है।",
  "Mobile number is required.": "मोबाइल नंबर आवश्यक है।",
  "Mobile number must be 10 digits.": "मोबाइल नंबर 10 अंकों का होना चाहिए।",
  "Age is required.": "आयु आवश्यक है।",
  "Age must be between 1 and 120.": "आयु 1 से 120 के बीच होनी चाहिए।",
  "Please select a gender.": "कृपया लिंग चुनें।",
  "Systolic BP must be 70–250 mmHg.": "सिस्टोलिक BP 70–250 mmHg होना चाहिए।",
  "Diastolic BP must be 40–150 mmHg.": "डायस्टोलिक BP 40–150 mmHg होना चाहिए।",
  "Enter both systolic and diastolic BP.": "सिस्टोलिक और डायस्टोलिक दोनों BP दर्ज करें।",
  "Systolic should be higher than diastolic.": "सिस्टोलिक, डायस्टोलिक से अधिक होना चाहिए।",
  "Heart rate must be 30–220 BPM.": "हृदय गति 30–220 BPM होनी चाहिए।",
  "Weight must be 10–300 kg.": "वज़न 10–300 किग्रा होना चाहिए।",
  "Height must be 50–250 cm.": "ऊँचाई 50–250 सेमी होनी चाहिए।",
  "Consent is required to save and share your report.": "रिपोर्ट सहेजने और साझा करने के लिए सहमति आवश्यक है।",
  "Please fix the highlighted fields before saving.": "सहेजने से पहले हाइलाइट किए गए फ़ील्ड ठीक करें।",
  "Could not save your health report. Please try again.": "स्वास्थ्य रिपोर्ट सहेजी नहीं जा सकी। कृपया पुनः प्रयास करें।",
  "Unable to reach the report service. Please check your connection and try again.": "रिपोर्ट सेवा तक पहुँचा नहीं जा सका। कृपया अपना कनेक्शन जाँचें और पुनः प्रयास करें।",
  Underweight: "कम वज़न",
  "Healthy Weight": "स्वस्थ वज़न",
  Overweight: "अधिक वज़न",
  Obesity: "मोटापा",
  "Hypertensive Emergency": "उच्च रक्तचाप आपातकाल",
  "Stage 2 Hypertension": "चरण 2 उच्च रक्तचाप",
  "Stage 1 Hypertension": "चरण 1 उच्च रक्तचाप",
  Elevated: "बढ़ा हुआ",
  Normal: "सामान्य",
  "Low pulse": "कम नाड़ी गति",
  "High pulse": "अधिक नाड़ी गति",
  "Check your details. When you save, your complete personalized health report will be generated.": "अपना विवरण जाँचें। सहेजने पर आपकी पूरी व्यक्तिगत स्वास्थ्य रिपोर्ट तैयार की जाएगी।",
  "Please answer all 21 lifestyle questions before continuing.": "आगे बढ़ने से पहले कृपया जीवनशैली के सभी 21 प्रश्नों के उत्तर दें।",
  "View Full Report": "पूरी रिपोर्ट देखें",
  "Hide Full Report": "पूरी रिपोर्ट छिपाएँ",
  "Download PDF": "PDF डाउनलोड करें",
  "Preparing PDF... {percent}%": "PDF तैयार हो रही है... {percent}%",
  "Print Report": "रिपोर्ट प्रिंट करें",
  "Could not generate PDF. Please try again.": "PDF तैयार नहीं हो सकी। कृपया पुनः प्रयास करें।",
  "Could not open the print window. Please allow pop-ups and try again.": "प्रिंट विंडो नहीं खुल सकी। कृपया पॉप-अप की अनुमति दें और पुनः प्रयास करें।",
  "Your personalized report is ready below. View the full report, download a PDF, print it or share it on WhatsApp.": "आपकी व्यक्तिगत रिपोर्ट नीचे तैयार है। पूरी रिपोर्ट देखें, PDF डाउनलोड करें, प्रिंट करें या WhatsApp पर साझा करें।",
  "Overall health assessment": "समग्र स्वास्थ्य मूल्यांकन",
  "Healthy habits followed": "अपनाई गई स्वस्थ आदतें",
  "Areas needing improvement": "सुधार की ज़रूरत वाले क्षेत्र",
  "Assessment ID": "मूल्यांकन आईडी",
  "Your answers were saved securely. Your complete personalized report includes your health assessment summary, recommendations only for areas that need improvement, your positive habits and practical next steps.": "आपके उत्तर सुरक्षित रूप से सहेजे गए हैं। आपकी पूरी व्यक्तिगत रिपोर्ट में स्वास्थ्य मूल्यांकन सारांश, केवल उन क्षेत्रों के लिए सिफारिशें जिनमें सुधार की ज़रूरत है, आपकी सकारात्मक आदतें और आगे के व्यावहारिक कदम शामिल हैं।",
  "Open the full report to review every section. Download PDF or print works for the entire report.": "हर अनुभाग देखने के लिए पूरी रिपोर्ट खोलें। PDF डाउनलोड या प्रिंट पूरी रिपोर्ट के लिए काम करता है।",
  "Plain text report": "सादा टेक्स्ट रिपोर्ट",
  "Your report is ready": "आपकी रिपोर्ट तैयार है",
  "Share report": "रिपोर्ट साझा करें",
  "Could not copy the report. Please try again.": "रिपोर्ट कॉपी नहीं हो सकी। कृपया पुनः प्रयास करें।",
};

type Step = 1 | 2 | 3 | 4;
type FormState = {
  fullName: string; mobileNumber: string; age: string; gender: string;
  systolicBp: string; diastolicBp: string; heartRate: string;
  weightKg: string; heightCm: string;
  consentGiven: boolean;
};

const initialForm: FormState = {
  fullName: "", mobileNumber: "", age: "", gender: "",
  systolicBp: "", diastolicBp: "", heartRate: "", weightKg: "", heightCm: "",
  consentGiven: false,
};

function num(v: string) { if (!v.trim()) return null; const n = Number(v); return Number.isFinite(n) ? n : null; }
function calcBmi(heightCm: number | null, weightKg: number | null) {
  if (!heightCm || !weightKg || heightCm <= 0 || weightKg <= 0) return null;
  return Math.round((weightKg / (heightCm / 100) ** 2) * 100) / 100;
}
function categoryBmi(v: number) { if (v < 18.5) return "Underweight"; if (v < 25) return "Healthy Weight"; if (v < 30) return "Overweight"; return "Obesity"; }
function categoryBp(sys: number, dia: number) {
  if (sys > 180 || dia > 120) return "Hypertensive Emergency";
  if (sys >= 140 || dia >= 90) return "Stage 2 Hypertension";
  if ((sys >= 130 && sys <= 139) || (dia >= 80 && dia <= 89)) return "Stage 1 Hypertension";
  if (sys >= 120 && sys <= 129 && dia < 80) return "Elevated";
  return "Normal";
}
function categoryPulse(v: number) { if (v < 60) return "Low pulse"; if (v <= 100) return "Normal"; return "High pulse"; }

function questionRowStyle(index: number) {
  if (index < 7) return "border-red-300 bg-red-100";
  if (index < 14) return "border-emerald-300 bg-emerald-100";
  return "border-yellow-300 bg-yellow-100";
}

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return; }
  const ta = document.createElement("textarea");
  ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta);
}

export default function ScoreQuestionnaire() {
  const language = useSyncExternalStore(
    subscribeToLanguage,
    getStoredLanguage,
    getServerLanguage,
  );
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<FormState>(initialForm);
  const [answers, setAnswers] = useState<(YesNo | null)[]>(() => LIFESTYLE_QUESTIONS.map(() => null));
  const [answerError, setAnswerError] = useState("");
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    patientCode: string;
    assessmentId: string;
    report: LifestyleReport;
    reportText: string;
    createdAt: string;
  } | null>(null);
  const [showFullReport, setShowFullReport] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState(0);
  const [actionError, setActionError] = useState("");
  const [whatsappNotice, setWhatsappNotice] = useState("");
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    document.documentElement.lang = language;
    return () => {
      document.documentElement.lang = "en";
    };
  }, [language]);

  const t = (text: string, vars?: Record<string, string | number>) => {
    let output = language === "hi" ? (HI[text] ?? text) : text;
    if (vars) {
      for (const [key, value] of Object.entries(vars)) {
        output = output.replaceAll(`{${key}}`, String(value));
      }
    }
    return output;
  };

  const toggleLanguage = () => {
    setStoredLanguage(language === "en" ? "hi" : "en");
  };

  const height = num(form.heightCm);
  const weight = num(form.weightKg);
  const systolic = num(form.systolicBp);
  const diastolic = num(form.diastolicBp);
  const pulse = num(form.heartRate);
  const bmi = useMemo(() => calcBmi(height, weight), [height, weight]);
  const allAnswered = answers.every((answer) => answer !== null);
  const lifestyleScore = useMemo(
    () => (allAnswered ? calculateLifestyleScore(answers as YesNo[]) : null),
    [allAnswered, answers],
  );
  const lifestyleBand = lifestyleScore !== null ? getScoreBand(lifestyleScore, language) : null;

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) { setForm((p) => ({ ...p, [key]: value })); }
  function touch(key: string) { setTouched((p) => ({ ...p, [key]: true })); }

  const errors: Record<string, string> = {};
  if (!form.fullName.trim()) errors.fullName = t("Name is required.");
  const mobileDigits = form.mobileNumber.replace(/\D/g, "");
  if (!mobileDigits) errors.mobileNumber = t("Mobile number is required.");
  else if (mobileDigits.length !== 10) errors.mobileNumber = t("Mobile number must be 10 digits.");
  const ageN = num(form.age);
  if (ageN === null) errors.age = t("Age is required.");
  else if (ageN < 1 || ageN > 120) errors.age = t("Age must be between 1 and 120.");
  if (!form.gender) errors.gender = t("Please select a gender.");
  if (systolic !== null && (systolic < 70 || systolic > 250)) errors.systolicBp = t("Systolic BP must be 70–250 mmHg.");
  if (diastolic !== null && (diastolic < 40 || diastolic > 150)) errors.diastolicBp = t("Diastolic BP must be 40–150 mmHg.");
  if ((form.systolicBp.trim() && !form.diastolicBp.trim()) || (!form.systolicBp.trim() && form.diastolicBp.trim())) errors.diastolicBp = errors.diastolicBp || t("Enter both systolic and diastolic BP.");
  if (systolic !== null && diastolic !== null && systolic <= diastolic) errors.diastolicBp = t("Systolic should be higher than diastolic.");
  if (pulse !== null && (pulse < 30 || pulse > 220)) errors.heartRate = t("Heart rate must be 30–220 BPM.");
  if (weight !== null && (weight < 10 || weight > 300)) errors.weightKg = t("Weight must be 10–300 kg.");
  if (height !== null && (height < 50 || height > 250)) errors.heightCm = t("Height must be 50–250 cm.");
  if (!form.consentGiven) errors.consentGiven = t("Consent is required to save and share your report.");

  function canGoNext(current: Step) {
    if (current === 1) return !errors.fullName && !errors.mobileNumber && !errors.age && !errors.gender;
    if (current === 2) return !errors.systolicBp && !errors.diastolicBp && !errors.heartRate && !errors.weightKg && !errors.heightCm;
    return true;
  }
  function markStep(s: Step) {
    const map: Record<Step, string[]> = { 1: ["fullName", "mobileNumber", "age", "gender"], 2: ["systolicBp","diastolicBp","heartRate","weightKg","heightCm"], 3: [], 4: ["consentGiven"] };
    const m: Record<string, boolean> = {}; for (const k of map[s]) m[k] = true; setTouched((p) => ({ ...p, ...m }));
  }
  function goNext() {
    markStep(step);
    if (step === 3) {
      if (!allAnswered) {
        setAnswerError(t("Please answer all 21 lifestyle questions before continuing."));
        return;
      }
      setAnswerError("");
    }
    if (!canGoNext(step)) return;
    setStep((s) => (Math.min(4, s + 1) as Step));
    window.requestAnimationFrame(() => document.getElementById("assessment-flow")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  function goBack() {
    setAnswerError("");
    setStep((s) => (Math.max(1, s - 1) as Step));
  }

  async function handleSubmit() {
    const all: Record<string, boolean> = {};
    for (const k of [...Object.keys(errors), "fullName","mobileNumber","age","gender","consentGiven"]) all[k] = true;
    setTouched((p) => ({ ...p, ...all }));

    if (!allAnswered) {
      setStep(3);
      setAnswerError(t("Please answer all 21 lifestyle questions before continuing."));
      setSubmitError(t("Please answer all 21 lifestyle questions before continuing."));
      return;
    }
    const nonConsentErrors = Object.keys(errors).filter((key) => key !== "consentGiven");
    if (nonConsentErrors.length > 0) {
      setSubmitError(t("Please fix the highlighted fields before saving."));
      setStep(1);
      return;
    }
    if (errors.consentGiven) {
      setSubmitError(errors.consentGiven);
      return;
    }
    if (!allAnswered) return;

    setSubmitError("");
    setSubmitting(true);
    try {
      const rawAnswers = answers as YesNo[];
      const res = await fetch("/api/health-screenings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, lifestyleAnswers: rawAnswers, language }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success || !json?.report) {
        throw new Error(json?.error || t("Could not save your health report. Please try again."));
      }
      const report = json.report as LifestyleReport;
      const patientCode = json.patient?.patientCode || report.patient.patientCode;
      const assessmentId = json.record?.id || report.patient.assessmentId;
      const reportText = typeof json.reportText === "string" ? json.reportText : "";
      setResult({
        patientCode,
        assessmentId,
        report,
        reportText,
        createdAt: json.record?.createdAt || report.patient.assessmentDate || new Date().toISOString(),
      });
      setShowFullReport(false);
      setActionError("");
      setWhatsappNotice("");
      setPdfProgress(0);
      window.requestAnimationFrame(() => document.getElementById("report-result")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (err: unknown) {
      setSubmitError(
        err instanceof TypeError
          ? t("Unable to reach the report service. Please check your connection and try again.")
          : getErrorMessage(err, t("Could not save your health report. Please try again.")),
      );
    } finally {
      setSubmitting(false);
    }
  }

  function toggleFullReport() {
    const next = !showFullReport;
    setShowFullReport(next);
    if (next) {
      window.requestAnimationFrame(() =>
        document.getElementById("full-report-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    }
  }
  async function handleCopy() {
    if (!result) return;
    try {
      await copyText(result.reportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setActionError(t("Could not copy the report. Please try again."));
    }
  }
  async function handleSendWhatsAppReport() {
    if (!result || sendingWhatsApp) return;
    setActionError("");
    setWhatsappNotice("");
    setSendingWhatsApp(true);
    try {
      const res = await fetch("/api/health-screenings/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assessmentId: result.assessmentId }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        if (json?.code === "WHATSAPP_NOT_CONFIGURED") {
          throw new Error(
            t("WhatsApp sending is not available right now. Please use Share on WhatsApp or Copy report instead."),
          );
        }
        throw new Error(
          json?.error || t("Could not send the report on WhatsApp. Please try again."),
        );
      }
      setWhatsappNotice(
        t("Your report has been sent to your WhatsApp number ({parts} message(s)).", {
          parts: Number(json?.parts) || 1,
        }),
      );
    } catch (err: unknown) {
      setActionError(
        err instanceof TypeError
          ? t("Unable to reach the report service. Please check your connection and try again.")
          : getErrorMessage(err, t("Could not send the report on WhatsApp. Please try again.")),
      );
    } finally {
      setSendingWhatsApp(false);
    }
  }
  function handleWhatsAppShare() {
    if (!result) return;
    const text = result.reportText;
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const url = isMobile
      ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`
      : `https://web.whatsapp.com/send?phone=${WHATSAPP_NUMBER}&text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }
  async function handleDownloadPdf() {
    if (!result || downloadingPdf) return;
    setActionError("");
    setDownloadingPdf(true);
    setPdfProgress(0);
    try {
      await downloadLifestyleReportPdf(result.report, {
        onProgress: (percent) => setPdfProgress(percent),
      });
    } catch (err) {
      console.error("PDF generation error:", err);
      setActionError(t("Could not generate PDF. Please try again."));
    } finally {
      setDownloadingPdf(false);
      setPdfProgress(0);
    }
  }
  function handlePrintReport() {
    if (!result) return;
    setActionError("");
    try {
      printLifestyleReport(result.report);
    } catch (err) {
      console.error("Print error:", err);
      setActionError(t("Could not open the print window. Please allow pop-ups and try again."));
    }
  }
  function startEdit() {
    setResult(null);
    setShowFullReport(false);
    setActionError("");
    setWhatsappNotice("");
    setSubmitError("");
    setStep(1);
    window.requestAnimationFrame(() => document.getElementById("assessment-flow")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  const bpCategory = systolic !== null && diastolic !== null && !errors.systolicBp && !errors.diastolicBp ? categoryBp(systolic, diastolic) : null;
  const pulseCategory = pulse !== null && !errors.heartRate ? categoryPulse(pulse) : null;
  const bmiCategory = bmi !== null ? categoryBmi(bmi) : null;
  const stepLabels = ["Personal details", "Health measurements", "Lifestyle assessment", "Review & save"];

  return (
    <main className="bg-[var(--sutra-porcelain)] text-[var(--sutra-ink)]">
      <button
        type="button"
        onClick={toggleLanguage}
        aria-label={language === "en" ? "Switch to Hindi" : "Switch to English"}
        className="fixed right-4 top-[88px] z-50 inline-flex min-h-11 items-center gap-2 border border-[var(--sutra-border-strong)] bg-white/95 px-4 text-sm font-semibold text-[var(--sutra-teal)] shadow-lg backdrop-blur transition-colors hover:bg-[var(--sutra-pale-sage)] sm:right-6"
      >
        <Languages size={16} strokeWidth={1.8} aria-hidden="true" />
        <span className="flex items-center gap-1.5">
          <span className={language === "en" ? "font-bold text-[var(--sutra-teal)]" : "text-[var(--sutra-muted)]"}>English</span>
          <span aria-hidden="true" className="text-[var(--sutra-muted)]">/</span>
          <span className={language === "hi" ? "font-bold text-[var(--sutra-teal)]" : "text-[var(--sutra-muted)]"}>हिंदी</span>
        </span>
      </button>

      <section aria-labelledby="assessment-title" className="relative flex min-h-[min(560px,calc(100svh-80px))] items-end overflow-hidden bg-[#172D29]">
        <div aria-hidden="true" className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url('/images/hero.webp')" }} />
        <div aria-hidden="true" className="absolute inset-0 bg-[#101C19]/55" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#101C19]/85 via-[#101C19]/55 to-[#101C19]/20" />
        <Container>
          <div className="relative z-10 max-w-4xl py-16 sm:py-20 lg:py-24">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/75">{t("Health screening & lifestyle assessment")}</p>
            <h1 id="assessment-title" className="mt-5 max-w-4xl font-[var(--font-serif)] text-[40px] font-medium leading-[1.02] tracking-[-0.04em] text-white sm:text-6xl">{t("Your Health Report, made simple")}</h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-white/85 sm:text-lg">{t("Fill in your details, answer 21 quick lifestyle questions, and get a complete health report you can save and share on WhatsApp.")}</p>
            <a href="#assessment-flow" className="mt-8 inline-flex min-h-12 items-center bg-[#F7F5EF] px-6 text-sm font-semibold text-[#17413D] transition-colors hover:bg-white">{t("Start")} <span aria-hidden="true" className="ml-3">→</span></a>
          </div>
        </Container>
      </section>

      <section id="assessment-flow" className="scroll-mt-24">
        <Container>
          <div className="mx-auto max-w-5xl py-10 sm:py-14">
            <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Progress">
              {stepLabels.map((label, i) => {
                const n = (i + 1) as Step; const active = step === n; const done = step > n || !!result;
                return (
                  <li key={label} className={`border px-3 py-3 ${active ? "border-[var(--sutra-teal)] bg-white" : done ? "border-[var(--sutra-teal)]/30 bg-[var(--sutra-pale-sage)]" : "border-[var(--sutra-border)] bg-white/70"}`}>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--sutra-muted)]">{t("Step {n}", { n })}</p>
                    <p className={`mt-1 text-sm font-medium ${active ? "text-[var(--sutra-teal)]" : "text-[var(--sutra-ink)]"}`}>{t(label)}</p>
                  </li>
                );
              })}
            </ol>

            {!result && (
              <div className="mt-8 border border-[var(--sutra-border)] bg-white p-5 sm:p-8">
                {step === 1 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--sutra-muted)]">{t("Step {n} of 4", { n: 1 })}</p>
                    <h2 className="mt-2 font-[var(--font-serif)] text-3xl sm:text-4xl">{t("Personal details")}</h2>
                    <p className="mt-3 text-sm leading-6 text-[var(--sutra-muted)]">{t("We use this to create your Patient ID and health report. Your details are kept private.")}</p>
                    <div className="mt-8 grid gap-5 sm:grid-cols-2">
                      <Field label={t("Name *")} id="fullName" error={touched.fullName ? errors.fullName : undefined}><input id="fullName" value={form.fullName} onChange={(e) => setField("fullName", e.target.value)} onBlur={() => touch("fullName")} className={inputClass(!!(touched.fullName && errors.fullName))} placeholder={t("Your name")} autoComplete="name" /></Field>
                      <Field label={t("Mobile number *")} id="mobileNumber" error={touched.mobileNumber ? errors.mobileNumber : undefined}><input id="mobileNumber" value={form.mobileNumber} onChange={(e) => setField("mobileNumber", e.target.value.replace(/\D/g, "").slice(0, 10))} onBlur={() => touch("mobileNumber")} className={inputClass(!!(touched.mobileNumber && errors.mobileNumber))} placeholder={t("e.g. 9876543210")} inputMode="numeric" autoComplete="tel" maxLength={10} /></Field>
                      <Field label={t("Age *")} id="age" error={touched.age ? errors.age : undefined}><input id="age" type="number" min={1} max={120} value={form.age} onChange={(e) => setField("age", e.target.value)} onBlur={() => touch("age")} className={inputClass(!!(touched.age && errors.age))} placeholder={t("Years")} inputMode="numeric" /></Field>
                      <Field label={t("Gender *")} id="gender" error={touched.gender ? errors.gender : undefined}>
                        <select id="gender" value={form.gender} onChange={(e) => setField("gender", e.target.value)} onBlur={() => touch("gender")} className={inputClass(!!(touched.gender && errors.gender))}>
                          <option value="">{t("Select gender")}</option><option value="Female">{t("Female")}</option><option value="Male">{t("Male")}</option>
                        </select>
                      </Field>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--sutra-muted)]">{t("Step {n} of 4", { n: 2 })}</p>
                    <h2 className="mt-2 font-[var(--font-serif)] text-3xl sm:text-4xl">{t("Health measurements")}</h2>
                    <p className="mt-3 text-sm leading-6 text-[var(--sutra-muted)]">{t("Enter what you know. All fields here are optional, but more details make a better report. BMI is calculated automatically.")}</p>
                    <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      <Field label={t("Systolic BP (mmHg)")} id="systolicBp" error={touched.systolicBp ? errors.systolicBp : undefined}><input id="systolicBp" type="number" inputMode="numeric" min={70} max={250} value={form.systolicBp} onChange={(e) => { setField("systolicBp", e.target.value); touch("systolicBp"); touch("diastolicBp"); }} onBlur={() => touch("systolicBp")} className={inputClass(!!(touched.systolicBp && errors.systolicBp))} placeholder={t("e.g. 120")} /></Field>
                      <Field label={t("Diastolic BP (mmHg)")} id="diastolicBp" error={touched.diastolicBp ? errors.diastolicBp : undefined}><input id="diastolicBp" type="number" inputMode="numeric" min={40} max={150} value={form.diastolicBp} onChange={(e) => { setField("diastolicBp", e.target.value); touch("systolicBp"); touch("diastolicBp"); }} onBlur={() => touch("diastolicBp")} className={inputClass(!!(touched.diastolicBp && errors.diastolicBp))} placeholder={t("e.g. 80")} /></Field>
                      <Field label={t("Heart rate (BPM)")} id="heartRate" error={touched.heartRate ? errors.heartRate : undefined}><input id="heartRate" type="number" inputMode="numeric" min={30} max={220} value={form.heartRate} onChange={(e) => setField("heartRate", e.target.value)} onBlur={() => touch("heartRate")} className={inputClass(!!(touched.heartRate && errors.heartRate))} placeholder={t("e.g. 72")} /></Field>
                      <Field label={t("Weight (kg)")} id="weightKg" error={touched.weightKg ? errors.weightKg : undefined}><input id="weightKg" type="number" inputMode="decimal" step="0.1" min={10} max={300} value={form.weightKg} onChange={(e) => setField("weightKg", e.target.value)} onBlur={() => touch("weightKg")} className={inputClass(!!(touched.weightKg && errors.weightKg))} placeholder={t("e.g. 65")} /></Field>
                      <Field label={t("Height (cm)")} id="heightCm" error={touched.heightCm ? errors.heightCm : undefined}><input id="heightCm" type="number" inputMode="decimal" step="0.1" min={50} max={250} value={form.heightCm} onChange={(e) => setField("heightCm", e.target.value)} onBlur={() => touch("heightCm")} className={inputClass(!!(touched.heightCm && errors.heightCm))} placeholder={t("e.g. 170")} /></Field>
                      <Field label={t("BMI (auto-calculated)")} id="bmi"><input id="bmi" readOnly value={bmi === null ? "—" : bmi.toFixed(2)} className="mt-2 h-12 w-full border border-[var(--sutra-border-strong)] bg-[var(--sutra-pale-sage)] px-4 font-[var(--font-serif)] text-xl text-[var(--sutra-teal)] outline-none" /></Field>
                    </div>
                    <div className="mt-6 flex flex-wrap gap-2 text-xs">{bpCategory && <Badge label={t("BP: {category}", { category: t(bpCategory) })} />}{pulseCategory && <Badge label={t("Pulse: {category}", { category: t(pulseCategory) })} />}{bmiCategory && <Badge label={t("BMI: {category}", { category: t(bmiCategory) })} />}</div>
                  </div>
                )}

                {step === 3 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--sutra-muted)]">{t("Step {n} of 4", { n: 3 })}</p>
                    <h2 className="mt-2 font-[var(--font-serif)] text-3xl sm:text-4xl">{t("Lifestyle assessment (21 questions)")}</h2>
                    <p className="mt-3 text-sm leading-6 text-[var(--sutra-muted)]">{t("Choose Yes or No based on your usual routine. Do you consume/ practice?")}</p>
                    {answerError && (
                      <div role="alert" className="mt-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {answerError}
                      </div>
                    )}
                    <div className="mt-6 space-y-3">
                      {LIFESTYLE_QUESTIONS.map((q, index) => {
                        const qText = language === "hi" ? q.hi : q.en;
                        const options: Array<{ label: string; value: YesNo }> = [
                          { label: t("Yes"), value: 1 },
                          { label: t("No"), value: 0 },
                        ];
                        return (
                          <fieldset key={index} className={`grid gap-4 border px-4 py-4 sm:grid-cols-[minmax(0,1fr)_170px] sm:items-center ${questionRowStyle(index)} ${answerError && answers[index] === null ? "ring-1 ring-red-400" : ""}`}>
                            <legend className="sr-only">{t("Question {n}", { n: index + 1 })}</legend>
                            <div className="grid grid-cols-[30px_minmax(0,1fr)] gap-3">
                              <span className="pt-0.5 font-[var(--font-serif)] text-sm text-[var(--sutra-sand)]">{String(index + 1).padStart(2, "0")}</span>
                              <div>
                                <p className="text-sm font-medium leading-6 text-[var(--sutra-ink)]">{qText}</p>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              {options.map(({ label, value }) => {
                                const selected = answers[index] === value;
                                return (
                                  <label key={label} className="cursor-pointer">
                                    <input
                                      type="radio"
                                      name={`q-${index}`}
                                      className="peer sr-only"
                                      checked={selected}
                                      onChange={() => {
                                        setAnswers((prev) => prev.map((a, i) => (i === index ? value : a)));
                                        setAnswerError("");
                                      }}
                                    />
                                    <span className={`flex min-h-10 items-center justify-center border px-3 text-sm font-medium ${selected ? "border-[var(--sutra-teal)] bg-[var(--sutra-teal)] text-white" : "border-[var(--sutra-border-strong)] bg-white text-[var(--sutra-muted)] hover:border-[var(--sutra-teal)]"}`}>{label}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </fieldset>
                        );
                      })}
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--sutra-muted)]">{t("Step {n} of 4", { n: 4 })}</p>
                    <h2 className="mt-2 font-[var(--font-serif)] text-3xl sm:text-4xl">{t("Review & save your report")}</h2>
                    <p className="mt-3 text-sm leading-6 text-[var(--sutra-muted)]">{t("Check your details. When you save, your complete personalized health report will be generated.")}</p>
                    <div className="mt-8 grid gap-6 lg:grid-cols-2">
                      <ReviewBlock title={t("Personal details")}>
                        <ReviewRow label={t("Name")} value={form.fullName || "-"} /><ReviewRow label={t("Mobile")} value={form.mobileNumber || "-"} />
                        <ReviewRow label={t("Age / Gender")} value={`${form.age || "-"} / ${form.gender ? t(form.gender) : "-"}`} />
                      </ReviewBlock>
                      <ReviewBlock title={t("Health measurements")}>
                        <ReviewRow label={t("Blood pressure")} value={form.systolicBp && form.diastolicBp ? `${form.systolicBp}/${form.diastolicBp} mmHg` : "-"} />
                        <ReviewRow label={t("Heart rate")} value={form.heartRate ? `${form.heartRate} BPM` : "-"} />
                        <ReviewRow label={t("Weight / Height")} value={`${form.weightKg || "-"} kg / ${form.heightCm || "-"} cm`} />
                        <ReviewRow label={t("BMI")} value={bmi !== null ? `${bmi.toFixed(2)} (${bmiCategory ? t(bmiCategory) : "-"})` : "-"} />
                        <ReviewRow label={t("Lifestyle score")} value={lifestyleScore !== null && lifestyleBand ? `${lifestyleScore} / 21 (${t(lifestyleBand.label)})` : "-"} />
                      </ReviewBlock>
                    </div>
                    <div className="mt-6">
                      <div className="border border-[var(--sutra-border)] bg-[var(--sutra-pale-sage)] p-5">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--sutra-muted)]">{t("Consent (required)")}</p>
                        <label className="mt-4 flex gap-3 text-sm leading-6 text-[var(--sutra-ink)]">
                          <input type="checkbox" checked={form.consentGiven} onChange={(e) => { setField("consentGiven", e.target.checked); touch("consentGiven"); }} className="mt-1 h-4 w-4 accent-[#173F35]" />
                          <span>{t("I confirm the information I provided is accurate to the best of my knowledge, and I consent to Sutra Health storing it for health screening and follow-up.")}</span>
                        </label>
                        {touched.consentGiven && errors.consentGiven && <p className="mt-2 text-xs text-red-700">{errors.consentGiven}</p>}
                        <p className="mt-4 text-xs leading-5 text-[var(--sutra-muted)]">{t("This report is for health screening support. It is not a medical diagnosis.")}</p>
                      </div>
                    </div>
                    {submitError && <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{submitError}</div>}
                  </div>
                )}

                <div className="mt-8 flex flex-col gap-3 border-t border-[var(--sutra-border)] pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <button type="button" onClick={goBack} disabled={step === 1 || submitting} className="inline-flex min-h-11 items-center justify-center border border-[var(--sutra-border-strong)] px-5 py-3 text-sm font-medium text-[var(--sutra-ink)] disabled:opacity-40">{t("Back")}</button>
                  {step < 4 ? (
                    <button type="button" onClick={goNext} className="inline-flex min-h-11 items-center justify-center bg-[var(--sutra-teal)] px-6 py-3 text-sm font-semibold text-white hover:bg-[var(--sutra-teal-hover)]">{t("Continue")} <span aria-hidden="true" className="ml-2">→</span></button>
                  ) : (
                    <button type="button" onClick={handleSubmit} disabled={submitting} className="inline-flex min-h-11 items-center justify-center bg-[var(--sutra-teal)] px-6 py-3 text-sm font-semibold text-white hover:bg-[var(--sutra-teal-hover)] disabled:opacity-60">{submitting ? t("Saving report...") : t("Save & generate report")}</button>
                  )}
                </div>
              </div>
            )}

            {result && (
              <div id="report-result" className="mt-8 scroll-mt-24">
                <div className="border border-[var(--sutra-border-strong)] bg-white p-5 sm:p-8">
                  <div className="flex flex-col gap-4 border-b border-[var(--sutra-border)] pb-6 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em] text-[#2F7A5E]">
                        <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" />
                        {t("Registration successful")}
                      </p>
                      <h2 className="mt-2 font-[var(--font-serif)] text-3xl text-[var(--sutra-ink)] sm:text-4xl">{t("Your report is ready")}</h2>
                      <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--sutra-muted)]">
                        {t("Your answers were saved securely. Your complete personalized report includes your health assessment summary, recommendations only for areas that need improvement, your positive habits and practical next steps.")}
                      </p>
                    </div>
                    <div className="shrink-0 border border-[var(--sutra-border)] bg-[var(--sutra-pale-sage)] px-4 py-3">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sutra-muted)]">{t("Patient ID")}</p>
                      <p className="mt-1 font-[var(--font-serif)] text-2xl text-[var(--sutra-teal)]">{result.patientCode}</p>
                    </div>
                  </div>

                  <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="border border-[var(--sutra-border)] bg-[#F7F9F7] p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--sutra-muted)]">{t("Overall lifestyle score")}</p>
                      <p className="mt-1 font-[var(--font-serif)] text-3xl text-[var(--sutra-teal)]">
                        {result.report.overall.score}
                        <span className="font-sans text-sm text-[var(--sutra-muted)]"> / 21 ({result.report.overall.percentage}%)</span>
                      </p>
                    </div>
                    <div className="border border-[var(--sutra-border)] bg-[#F7F9F7] p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--sutra-muted)]">{t("Overall health assessment")}</p>
                      <p className="mt-1 inline-flex items-center gap-2 text-xl font-bold text-[var(--sutra-teal)]">
                        {result.report.overall.categoryLabel}
                      </p>
                    </div>
                    <div className="border border-[var(--sutra-border)] bg-[#F7F9F7] p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--sutra-muted)]">{t("Healthy habits followed")}</p>
                      <p className="mt-1 font-[var(--font-serif)] text-3xl text-[#2F7A5E]">{result.report.overall.healthyCount}<span className="font-sans text-sm text-[var(--sutra-muted)]"> / 21</span></p>
                    </div>
                    <div className="border border-[var(--sutra-border)] bg-[#F7F9F7] p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--sutra-muted)]">{t("Areas needing improvement")}</p>
                      <p className="mt-1 font-[var(--font-serif)] text-3xl text-[#8A5A12]">{result.report.overall.improvementCount}<span className="font-sans text-sm text-[var(--sutra-muted)]"> / 21</span></p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-[var(--sutra-border)] bg-white px-4 py-3 text-xs text-[var(--sutra-muted)]">
                    <span>{t("Assessment ID")}: <strong className="font-semibold text-[var(--sutra-ink)]">{result.assessmentId}</strong></span>
                    <span>{result.report.labels.assessmentDate}: <strong className="font-semibold text-[var(--sutra-ink)]">{result.report.patient.assessmentDateLabel}</strong></span>
                  </div>

                  {actionError && (
                    <div role="alert" className="mt-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                      {actionError}
                    </div>
                  )}
                  {whatsappNotice && (
                    <div role="status" className="mt-4 border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                      {whatsappNotice}
                    </div>
                  )}

                  <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <button
                      type="button"
                      onClick={toggleFullReport}
                      className="inline-flex min-h-12 items-center justify-center gap-2 bg-[var(--sutra-teal)] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--sutra-teal-hover)]"
                      aria-expanded={showFullReport}
                      aria-controls="full-report-panel"
                    >
                      <FileText size={17} strokeWidth={1.9} aria-hidden="true" />
                      {showFullReport ? t("Hide Full Report") : t("View Full Report")}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadPdf}
                      disabled={downloadingPdf}
                      className="inline-flex min-h-12 items-center justify-center gap-2 border border-[var(--sutra-border-strong)] bg-white px-5 py-3 text-sm font-semibold text-[var(--sutra-ink)] transition-colors hover:bg-[var(--sutra-pale-sage)] disabled:opacity-60"
                    >
                      <Download size={17} strokeWidth={1.9} aria-hidden="true" />
                      {downloadingPdf ? t("Preparing PDF... {percent}%", { percent: pdfProgress }) : t("Download PDF")}
                    </button>
                    <button
                      type="button"
                      onClick={handlePrintReport}
                      className="inline-flex min-h-12 items-center justify-center gap-2 border border-[var(--sutra-border-strong)] bg-white px-5 py-3 text-sm font-semibold text-[var(--sutra-ink)] transition-colors hover:bg-[var(--sutra-pale-sage)]"
                    >
                      <Printer size={17} strokeWidth={1.9} aria-hidden="true" />
                      {t("Print Report")}
                    </button>
                    <button
                      type="button"
                      onClick={handleSendWhatsAppReport}
                      disabled={sendingWhatsApp}
                      className="inline-flex min-h-12 items-center justify-center gap-2 bg-[#1F8F5F] px-5 py-3 text-sm font-semibold text-white hover:bg-[#18734C] disabled:opacity-60"
                    >
                      <MessageCircle size={17} strokeWidth={1.9} aria-hidden="true" />
                      {sendingWhatsApp ? t("Sending on WhatsApp...") : t("Send to my WhatsApp")}
                    </button>
                    <button type="button" onClick={handleWhatsAppShare} className="inline-flex min-h-12 items-center justify-center border border-[#1F8F5F] bg-white px-5 py-3 text-sm font-semibold text-[#18734C] hover:bg-[#EAF6EF]">{t("Share on WhatsApp")}</button>
                    <button type="button" onClick={handleCopy} className="inline-flex min-h-12 items-center justify-center border border-[var(--sutra-border-strong)] bg-white px-5 py-3 text-sm font-semibold text-[var(--sutra-ink)] hover:bg-[var(--sutra-pale-sage)]">{copied ? t("Copied") : t("Copy report")}</button>
                    <button type="button" onClick={startEdit} className="inline-flex min-h-12 items-center justify-center border border-[var(--sutra-border-strong)] bg-white px-5 py-3 text-sm font-medium text-[var(--sutra-ink)] hover:bg-[var(--sutra-pale-sage)]">{t("Edit details")}</button>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-[var(--sutra-muted)]">
                    {t("Open the full report to review every section. Download PDF or print works for the entire report.")}
                  </p>

                  <details className="mt-5 border border-[var(--sutra-border)] bg-[#FCFCFA] p-4">
                    <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.12em] text-[var(--sutra-muted)]">
                      {t("Plain text report")}
                    </summary>
                    <textarea
                      readOnly
                      value={result.reportText}
                      className="mt-3 min-h-[260px] w-full border border-[var(--sutra-border-strong)] bg-white p-3 font-mono text-xs leading-5 text-[var(--sutra-ink)] outline-none"
                      aria-label={t("Health report text")}
                    />
                  </details>

                  <div className="mt-6 border border-[var(--sutra-border)] bg-[var(--sutra-pale-sage)] p-4 text-xs leading-5 text-[var(--sutra-muted)]">
                    <p className="font-semibold text-[var(--sutra-ink)]">{t("Privacy")}</p>
                    <p className="mt-1">{t("No public report link is created. The report is shared only when you choose to download, print, send it to your WhatsApp number or share it as text.")}</p>
                  </div>

                  {showFullReport && (
                    <div id="full-report-panel" className="mt-8 scroll-mt-24">
                      <LifestyleReportView report={result.report} />
                    </div>
                  )}

                  <div className="mt-6 border border-emerald-200 bg-emerald-50 p-5 sm:p-6">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-700">{t(getWelcomeTitle(language))}</p>
                    <p className="mt-2 text-sm leading-6 text-emerald-900">{t(getWelcomeMessage(language))}</p>
                    <Link href="/book-appointment" className="mt-4 inline-flex min-h-11 items-center justify-center bg-[var(--sutra-teal)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--sutra-teal-hover)]">
                      {t("Book a consultation")}
                      <span aria-hidden="true" className="ml-2">→</span>
                    </Link>
                  </div>
                </div>
              </div>
            )}

            <p className="mt-6 text-xs leading-5 text-[var(--sutra-muted)]">{t("This tool is for health screening and self-reflection. It is not a diagnosis or medical advice.")}</p>
          </div>
        </Container>
      </section>
    </main>
  );
}

function Field({ label, id, error, hint, children }: { label: string; id: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-[var(--sutra-ink)]">{label}</label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs leading-5 text-[var(--sutra-muted)]">{hint}</p>}
      {error && <p className="mt-1.5 text-xs leading-5 text-red-700" role="alert">{error}</p>}
    </div>
  );
}
function ReviewBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (<div className="border border-[var(--sutra-border)] bg-white p-5"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--sutra-muted)]">{title}</p><div className="mt-4 space-y-2">{children}</div></div>);
}
function ReviewRow({ label, value }: { label: string; value: string }) {
  return (<div className="flex gap-3 text-sm"><span className="w-36 shrink-0 text-[var(--sutra-muted)]">{label}</span><span className="min-w-0 text-[var(--sutra-ink)] break-words">{value}</span></div>);
}
function Badge({ label }: { label: string }) { return <span className="inline-flex items-center rounded-full border border-[var(--sutra-border-strong)] bg-white px-3 py-1 text-[var(--sutra-muted)]">{label}</span>; }
function inputClass(invalid: boolean) { return `mt-2 h-12 w-full border bg-white px-4 text-[15px] text-[var(--sutra-ink)] outline-none transition-colors placeholder:text-[var(--sutra-muted)] focus:border-[var(--sutra-teal)] ${invalid ? "border-red-500" : "border-[var(--sutra-border-strong)]"}`; }

