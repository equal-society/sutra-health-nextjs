"use client";

import Container from "@/components/shared/Container";
import { useMemo, useState } from "react";

const QUESTIONS = [
  "Deep fried foods – Fries, Pakoras, Samosa, Kachori etc. / डीप फ्राइड फूड्स – फ्राइज, पकोड़े, समोसा, कचौरी आदि",
  "Processed / Packaged food – Chips, Patties, Bread, Biscuits, Sauces / प्रोसेस्ड / पैकेज्ड फूड – चिप्स, पैटीज़, ब्रेड, बिस्किट, सॉस",
  "Confectionery – Sweets, Chocolates, Toffees, Cakes, Pastries, Ice-Cream / कन्फेक्शनरी – मिठाइयाँ, चॉकलेट, टॉफी, केक, पेस्ट्रीज़, आइसक्रीम",
  "Carbonated drinks – Soft drinks, Sodas / कार्बोनेटेड ड्रिंक्स – सॉफ्ट ड्रिंक्स, सोडा",
  "Caffeinated drinks – Tea and Coffee with Milk / कैफीन युक्त ड्रिंक – दूध और चाय / कॉफी",
  "Meat – Red Meat / मांस – रेड मीट",
  "Alcohol / शराब",
  "Vegetables – Seasonal and green leafy vegetables, salads, chutney / सब्ज़ियाँ – मौसमी और हरी पत्तेदार सब्ज़ियाँ, सलाद, चटनी",
  "Fruits – Seasonal fruits / फल – मौसमी फल",
  "Cereals – Whole wheat, parboiled rice, millets, fermented cereals / अनाज – साबुत गेहूं, उबला चावल, मोटे अनाज, फर्मेंटेड अनाज",
  "Pulses – Whole pulses, beans, sprouted lentils and gram / दालें – साबुत दालें, बीन्स, अंकुरित दाल और चना",
  "Dairy – Toned milk, curd, buttermilk / डेयरी – टोन्ड दूध, दही, छाछ",
  "Oils & Fats – Cook in little oil, steam or boil food, add ghee on top / तेल और वसा – कम तेल में पकाएँ, भाप या उबाल कर पकाएँ, ऊपर से घी डालें",
  "Sugars – Jaggery, honey, dates, raisins (in moderation) / शुगर – गुड़, शहद, खजूर, किशमिश (संयमित मात्रा में)",
  "Walk / Exercise / Yoga / Pranayama for at least 30 minutes daily / प्रतिदिन कम से कम 30 मिनट टहलना / व्यायाम / योग / प्राणायाम",
  "Daily Sun Exposure / प्रतिदिन धूप लेना",
  "Maintain Healthy Body Weight (BMI below 25) / स्वस्थ शरीर वजन बनाए रखें (BMI 25 से कम)",
  "Drink Adequate Water / पर्याप्त पानी पिएँ",
  "Live Stress-Free Life and Proper Sleep / तनावमुक्त जीवन और पर्याप्त नींद",
  "Abstain from Addiction (Tobacco, Alcohol, Drugs, Screen) / नशे से दूर रहें (तम्बाकू, शराब, ड्रग्स, स्क्रीन)",
  "Meal Times Should Be Fixed. Avoid Overeating / भोजन का समय निश्चित रखें। अधिक भोजन से बचें",
];

type Step = 1 | 2 | 3 | 4;
type FormState = {
  fullName: string; mobileNumber: string; age: string; gender: string; location: string;
  registrationSource: "home" | "chemist" | "clinic" | "website";
  systolicBp: string; diastolicBp: string; heartRate: string; bodyTemperature: string;
  weightKg: string; heightCm: string; bloodSugar: string;
  existingHealthConditions: string; currentSymptoms: string; additionalNotes: string;
  consentGiven: boolean;
};

const initialForm: FormState = {
  fullName: "", mobileNumber: "", age: "", gender: "", location: "", registrationSource: "website",
  systolicBp: "", diastolicBp: "", heartRate: "", bodyTemperature: "", weightKg: "", heightCm: "",
  bloodSugar: "", existingHealthConditions: "", currentSymptoms: "", additionalNotes: "", consentGiven: false,
};

function num(v: string) { if (!v.trim()) return null; const n = Number(v); return Number.isFinite(n) ? n : null; }
function calcBmi(heightCm: number | null, weightKg: number | null) {
  if (!heightCm || !weightKg || heightCm <= 0 || weightKg <= 0) return null;
  return Math.round((weightKg / (heightCm / 100) ** 2) * 100) / 100;
}
function fmtDateTime(d = new Date()) { return d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", hour12: true }); }
function categoryBmi(v: number) { if (v < 18.5) return "Underweight"; if (v < 25) return "Healthy Weight"; if (v < 30) return "Overweight"; return "Obesity"; }
function categoryBp(sys: number, dia: number) {
  if (sys > 180 || dia > 120) return "Hypertensive Emergency";
  if (sys >= 140 || dia >= 90) return "Stage 2 Hypertension";
  if ((sys >= 130 && sys <= 139) || (dia >= 80 && dia <= 89)) return "Stage 1 Hypertension";
  if (sys >= 120 && sys <= 129 && dia < 80) return "Elevated";
  return "Normal";
}
function categoryPulse(v: number) { if (v < 60) return "Low pulse"; if (v <= 100) return "Normal"; return "High pulse"; }

function makeReportText(args: { patientCode: string; form: FormState; bmi: number | null; lifestyleScore: number; createdAt: string; }) {
  const { patientCode, form, bmi, lifestyleScore, createdAt } = args;
  const bp = form.systolicBp && form.diastolicBp ? `${form.systolicBp}/${form.diastolicBp} mmHg` : (form.systolicBp || form.diastolicBp ? `${form.systolicBp || "-"}/${form.diastolicBp || "-"} mmHg` : "-");
  return [
    "HEALTH SCREENING REPORT",
    "",
    `Patient ID: ${patientCode}`,
    `Name: ${form.fullName}`,
    `Age: ${form.age}`,
    `Gender: ${form.gender}`,
    form.location ? `Location: ${form.location}` : null,
    "",
    "Health Measurements",
    `- Blood Pressure: ${bp}`,
    `- Heart Rate: ${form.heartRate || "-"} BPM`,
    `- Temperature: ${form.bodyTemperature || "-"} °F`,
    `- Weight: ${form.weightKg || "-"} kg`,
    `- Height: ${form.heightCm || "-"} cm`,
    `- BMI: ${bmi ?? "-"}`,
    `- Blood Sugar: ${form.bloodSugar || "-"}`,
    `- Lifestyle Assessment Score: ${lifestyleScore}/21`,
    "",
    "Health Information",
    `- Existing Health Conditions: ${form.existingHealthConditions || "-"}`,
    `- Current Symptoms: ${form.currentSymptoms || "-"}`,
    `- Additional Notes: ${form.additionalNotes || "-"}`,
    "",
    `Report Date: ${createdAt}`,
    "",
    "Disclaimer: This report contains recorded health measurements and is not a medical diagnosis. Please consult a qualified healthcare professional for interpretation.",
  ].filter((l) => l !== null).join("\n");
}

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return; }
  const ta = document.createElement("textarea");
  ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta);
}

export default function ScoreQuestionnaire() {
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<FormState>(initialForm);
  const [answers, setAnswers] = useState<number[]>(QUESTIONS.map(() => 0));
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ patientCode: string; reportText: string; createdAt: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const height = num(form.heightCm);
  const weight = num(form.weightKg);
  const systolic = num(form.systolicBp);
  const diastolic = num(form.diastolicBp);
  const pulse = num(form.heartRate);
  const temp = num(form.bodyTemperature);
  const bmi = useMemo(() => calcBmi(height, weight), [height, weight]);
  const lifestyleScore = useMemo(() => answers.reduce((s, v) => s + v, 0), [answers]);

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) { setForm((p) => ({ ...p, [key]: value })); }
  function touch(key: string) { setTouched((p) => ({ ...p, [key]: true })); }

  const errors: Record<string, string> = {};
  if (!form.fullName.trim()) errors.fullName = "Full name is required.";
  const mobileDigits = form.mobileNumber.replace(/\D/g, "");
  if (!mobileDigits) errors.mobileNumber = "Mobile number is required.";
  else if (mobileDigits.length < 8 || mobileDigits.length > 15) errors.mobileNumber = "Enter a valid mobile number.";
  const ageN = num(form.age);
  if (ageN === null) errors.age = "Age is required.";
  else if (ageN < 1 || ageN > 120) errors.age = "Age must be between 1 and 120.";
  if (!form.gender) errors.gender = "Please select a gender.";
  if (systolic !== null && (systolic < 70 || systolic > 250)) errors.systolicBp = "Systolic BP must be 70–250 mmHg.";
  if (diastolic !== null && (diastolic < 40 || diastolic > 150)) errors.diastolicBp = "Diastolic BP must be 40–150 mmHg.";
  if ((form.systolicBp.trim() && !form.diastolicBp.trim()) || (!form.systolicBp.trim() && form.diastolicBp.trim())) errors.diastolicBp = errors.diastolicBp || "Enter both systolic and diastolic BP.";
  if (systolic !== null && diastolic !== null && systolic <= diastolic) errors.diastolicBp = "Systolic should be higher than diastolic.";
  if (pulse !== null && (pulse < 30 || pulse > 220)) errors.heartRate = "Heart rate must be 30–220 BPM.";
  if (temp !== null && (temp < 90 || temp > 110)) errors.bodyTemperature = "Temperature must be 90–110 °F.";
  if (weight !== null && (weight < 10 || weight > 300)) errors.weightKg = "Weight must be 10–300 kg.";
  if (height !== null && (height < 50 || height > 250)) errors.heightCm = "Height must be 50–250 cm.";
  if (!form.consentGiven) errors.consentGiven = "Consent is required to save and share your report.";

  function canGoNext(current: Step) {
    if (current === 1) return !errors.fullName && !errors.mobileNumber && !errors.age && !errors.gender;
    if (current === 2) return !errors.systolicBp && !errors.diastolicBp && !errors.heartRate && !errors.bodyTemperature && !errors.weightKg && !errors.heightCm;
    return true;
  }
  function markStep(s: Step) {
    const map: Record<Step, string[]> = { 1: ["fullName", "mobileNumber", "age", "gender"], 2: ["systolicBp","diastolicBp","heartRate","bodyTemperature","weightKg","heightCm"], 3: [], 4: ["consentGiven"] };
    const m: Record<string, boolean> = {}; for (const k of map[s]) m[k] = true; setTouched((p) => ({ ...p, ...m }));
  }
  function goNext() { markStep(step); if (!canGoNext(step)) return; setStep((s) => (Math.min(4, s + 1) as Step)); window.requestAnimationFrame(() => document.getElementById("assessment-flow")?.scrollIntoView({ behavior: "smooth", block: "start" })); }
  function goBack() { setStep((s) => (Math.max(1, s - 1) as Step)); }

  async function handleSubmit() {
    const all: Record<string, boolean> = {};
    for (const k of [...Object.keys(errors), "fullName","mobileNumber","age","gender","consentGiven"]) all[k] = true;
    setTouched((p) => ({ ...p, ...all }));
    if (Object.keys(errors).length > 0) { setSubmitError("Please fix the highlighted fields before saving."); setStep(1); return; }
    setSubmitError(""); setSubmitting(true);
    // Open a window synchronously on the save click to avoid popup blockers,
    // then navigate it to WhatsApp after the report is saved.
    const waWindow = window.open("about:blank", "_blank");
    try {
      const backend = (process.env.NEXT_PUBLIC_BACKEND_URL || "").replace(/\/$/, "");
      const url = backend ? `${backend}/api/health-screenings` : "/api/health-screenings";
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, lifestyleScore, lifestyleAnswers: answers }) });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) throw new Error(json?.error || "Could not save your health report. Please try again.");
      const reportText = json.reportText || makeReportText({ patientCode: json.patient?.patientCode || "HLT-0000", form, bmi, lifestyleScore, createdAt: fmtDateTime() });
      const patientCode = json.patient?.patientCode || "HLT-0000";
      setResult({ patientCode, reportText, createdAt: json.record?.createdAt || new Date().toISOString() });
      window.requestAnimationFrame(() => document.getElementById("report-result")?.scrollIntoView({ behavior: "smooth", block: "start" }));
      // Open WhatsApp with the report pre-filled. User reviews and presses Send manually.
      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      const wa = isMobile
        ? `https://wa.me/?text=${encodeURIComponent(reportText)}`
        : `https://web.whatsapp.com/send?text=${encodeURIComponent(reportText)}`;
      if (waWindow && !waWindow.closed) {
        waWindow.location.href = wa;
      } else {
        window.open(wa, "_blank", "noopener,noreferrer");
      }
    } catch (e: any) {
      if (waWindow && !waWindow.closed) waWindow.close();
      setSubmitError(e?.message || "Could not save your health report. Please try again.");
    }
    finally { setSubmitting(false); }
  }

  async function handleCopy() { if (!result) return; await copyText(result.reportText); setCopied(true); setTimeout(() => setCopied(false), 2000); }
  async function handleWhatsAppShare() {
    if (!result) return;
    const text = result.reportText;
    if (navigator.share) { try { await navigator.share({ title: "Health Screening Report", text }); return; } catch { /* fall back */ } }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }
  function startEdit() { setResult(null); setStep(1); window.requestAnimationFrame(() => document.getElementById("assessment-flow")?.scrollIntoView({ behavior: "smooth", block: "start" })); }

  const bpCategory = systolic !== null && diastolic !== null && !errors.systolicBp && !errors.diastolicBp ? categoryBp(systolic, diastolic) : null;
  const pulseCategory = pulse !== null && !errors.heartRate ? categoryPulse(pulse) : null;
  const bmiCategory = bmi !== null ? categoryBmi(bmi) : null;
  const stepLabels = ["Personal details", "Health measurements", "Lifestyle assessment", "Review & save"];

  return (
    <main className="bg-[var(--sutra-porcelain)] text-[var(--sutra-ink)]">
      <section aria-labelledby="assessment-title" className="relative flex min-h-[min(560px,calc(100svh-80px))] items-end overflow-hidden bg-[#172D29]">
        <div aria-hidden="true" className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url('/images/hero.webp')" }} />
        <div aria-hidden="true" className="absolute inset-0 bg-[#101C19]/55" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#101C19]/85 via-[#101C19]/55 to-[#101C19]/20" />
        <Container>
          <div className="relative z-10 max-w-4xl py-16 sm:py-20 lg:py-24">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/75">Health screening & lifestyle assessment</p>
            <h1 id="assessment-title" className="mt-5 max-w-4xl font-[var(--font-serif)] text-[40px] font-medium leading-[1.02] tracking-[-0.04em] text-white sm:text-6xl">Your Health Report, made simple</h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-white/85 sm:text-lg">Fill in your details, answer 21 quick lifestyle questions, and get a complete health report you can save and share on WhatsApp.</p>
            <a href="#assessment-flow" className="mt-8 inline-flex min-h-12 items-center bg-[#F7F5EF] px-6 text-sm font-semibold text-[#17413D] transition-colors hover:bg-white">Start <span aria-hidden="true" className="ml-3">→</span></a>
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
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--sutra-muted)]">Step {n}</p>
                    <p className={`mt-1 text-sm font-medium ${active ? "text-[var(--sutra-teal)]" : "text-[var(--sutra-ink)]"}`}>{label}</p>
                  </li>
                );
              })}
            </ol>

            {!result && (
              <div className="mt-8 border border-[var(--sutra-border)] bg-white p-5 sm:p-8">
                {step === 1 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--sutra-muted)]">Step 1 of 4</p>
                    <h2 className="mt-2 font-[var(--font-serif)] text-3xl sm:text-4xl">Personal details</h2>
                    <p className="mt-3 text-sm leading-6 text-[var(--sutra-muted)]">We use this to create your Patient ID and health report. Your details are kept private.</p>
                    <div className="mt-8 grid gap-5 sm:grid-cols-2">
                      <Field label="Full name *" id="fullName" error={touched.fullName ? errors.fullName : undefined}><input id="fullName" value={form.fullName} onChange={(e) => setField("fullName", e.target.value)} onBlur={() => touch("fullName")} className={inputClass(!!(touched.fullName && errors.fullName))} placeholder="Your full name" autoComplete="name" /></Field>
                      <Field label="Mobile number *" id="mobileNumber" error={touched.mobileNumber ? errors.mobileNumber : undefined}><input id="mobileNumber" value={form.mobileNumber} onChange={(e) => setField("mobileNumber", e.target.value)} onBlur={() => touch("mobileNumber")} className={inputClass(!!(touched.mobileNumber && errors.mobileNumber))} placeholder="e.g. 9876543210" inputMode="tel" autoComplete="tel" /></Field>
                      <Field label="Age *" id="age" error={touched.age ? errors.age : undefined}><input id="age" type="number" min={1} max={120} value={form.age} onChange={(e) => setField("age", e.target.value)} onBlur={() => touch("age")} className={inputClass(!!(touched.age && errors.age))} placeholder="Years" inputMode="numeric" /></Field>
                      <Field label="Gender *" id="gender" error={touched.gender ? errors.gender : undefined}>
                        <select id="gender" value={form.gender} onChange={(e) => setField("gender", e.target.value)} onBlur={() => touch("gender")} className={inputClass(!!(touched.gender && errors.gender))}>
                          <option value="">Select gender</option><option value="Female">Female</option><option value="Male">Male</option><option value="Other">Other</option><option value="Prefer not to say">Prefer not to say</option>
                        </select>
                      </Field>
                      <Field label="Location" id="location"><input id="location" value={form.location} onChange={(e) => setField("location", e.target.value)} className={inputClass(false)} placeholder="City / area (optional)" autoComplete="address-level2" /></Field>
                      <Field label="Registration source" id="registrationSource" hint="Where is this screening being done?">
                        <select id="registrationSource" value={form.registrationSource} onChange={(e) => setField("registrationSource", e.target.value as FormState["registrationSource"])} className={inputClass(false)}>
                          <option value="website">Website / self</option><option value="home">Home visit</option><option value="chemist">Chemist / pharmacy</option><option value="clinic">Clinic</option>
                        </select>
                      </Field>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--sutra-muted)]">Step 2 of 4</p>
                    <h2 className="mt-2 font-[var(--font-serif)] text-3xl sm:text-4xl">Health measurements</h2>
                    <p className="mt-3 text-sm leading-6 text-[var(--sutra-muted)]">Enter what you know. All fields here are optional, but more details make a better report. BMI is calculated automatically.</p>
                    <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      <Field label="Systolic BP (mmHg)" id="systolicBp" error={touched.systolicBp ? errors.systolicBp : undefined}><input id="systolicBp" type="number" inputMode="numeric" min={70} max={250} value={form.systolicBp} onChange={(e) => { setField("systolicBp", e.target.value); touch("systolicBp"); touch("diastolicBp"); }} onBlur={() => touch("systolicBp")} className={inputClass(!!(touched.systolicBp && errors.systolicBp))} placeholder="e.g. 120" /></Field>
                      <Field label="Diastolic BP (mmHg)" id="diastolicBp" error={touched.diastolicBp ? errors.diastolicBp : undefined}><input id="diastolicBp" type="number" inputMode="numeric" min={40} max={150} value={form.diastolicBp} onChange={(e) => { setField("diastolicBp", e.target.value); touch("systolicBp"); touch("diastolicBp"); }} onBlur={() => touch("diastolicBp")} className={inputClass(!!(touched.diastolicBp && errors.diastolicBp))} placeholder="e.g. 80" /></Field>
                      <Field label="Heart rate (BPM)" id="heartRate" error={touched.heartRate ? errors.heartRate : undefined}><input id="heartRate" type="number" inputMode="numeric" min={30} max={220} value={form.heartRate} onChange={(e) => setField("heartRate", e.target.value)} onBlur={() => touch("heartRate")} className={inputClass(!!(touched.heartRate && errors.heartRate))} placeholder="e.g. 72" /></Field>
                      <Field label="Body temperature (°F)" id="bodyTemperature" error={touched.bodyTemperature ? errors.bodyTemperature : undefined}><input id="bodyTemperature" type="number" inputMode="decimal" step="0.1" min={90} max={110} value={form.bodyTemperature} onChange={(e) => setField("bodyTemperature", e.target.value)} onBlur={() => touch("bodyTemperature")} className={inputClass(!!(touched.bodyTemperature && errors.bodyTemperature))} placeholder="e.g. 98.6" /></Field>
                      <Field label="Weight (kg)" id="weightKg" error={touched.weightKg ? errors.weightKg : undefined}><input id="weightKg" type="number" inputMode="decimal" step="0.1" min={10} max={300} value={form.weightKg} onChange={(e) => setField("weightKg", e.target.value)} onBlur={() => touch("weightKg")} className={inputClass(!!(touched.weightKg && errors.weightKg))} placeholder="e.g. 65" /></Field>
                      <Field label="Height (cm)" id="heightCm" error={touched.heightCm ? errors.heightCm : undefined}><input id="heightCm" type="number" inputMode="decimal" step="0.1" min={50} max={250} value={form.heightCm} onChange={(e) => setField("heightCm", e.target.value)} onBlur={() => touch("heightCm")} className={inputClass(!!(touched.heightCm && errors.heightCm))} placeholder="e.g. 170" /></Field>
                      <Field label="BMI (auto-calculated)" id="bmi"><input id="bmi" readOnly value={bmi === null ? "—" : bmi.toFixed(2)} className="mt-2 h-12 w-full border border-[var(--sutra-border-strong)] bg-[var(--sutra-pale-sage)] px-4 font-[var(--font-serif)] text-xl text-[var(--sutra-teal)] outline-none" /></Field>
                      <Field label="Blood sugar (optional)" id="bloodSugar" hint="e.g. fasting 98 mg/dL"><input id="bloodSugar" value={form.bloodSugar} onChange={(e) => setField("bloodSugar", e.target.value)} className={inputClass(false)} placeholder="Optional" /></Field>
                    </div>
                    <div className="mt-6 flex flex-wrap gap-2 text-xs">{bpCategory && <Badge label={`BP: ${bpCategory}`} />}{pulseCategory && <Badge label={`Pulse: ${pulseCategory}`} />}{bmiCategory && <Badge label={`BMI: ${bmiCategory}`} />}</div>
                    <div className="mt-8 grid gap-5">
                      <Field label="Existing health conditions" id="existingHealthConditions"><textarea id="existingHealthConditions" value={form.existingHealthConditions} onChange={(e) => setField("existingHealthConditions", e.target.value)} className={textAreaClass()} rows={3} placeholder="e.g. diabetes, hypertension, none" /></Field>
                      <Field label="Current symptoms" id="currentSymptoms"><textarea id="currentSymptoms" value={form.currentSymptoms} onChange={(e) => setField("currentSymptoms", e.target.value)} className={textAreaClass()} rows={3} placeholder="e.g. headache, fatigue, none" /></Field>
                      <Field label="Additional notes" id="additionalNotes"><textarea id="additionalNotes" value={form.additionalNotes} onChange={(e) => setField("additionalNotes", e.target.value)} className={textAreaClass()} rows={3} placeholder="Anything else you want to include" /></Field>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--sutra-muted)]">Step 3 of 4</p>
                    <h2 className="mt-2 font-[var(--font-serif)] text-3xl sm:text-4xl">Lifestyle assessment (21 questions)</h2>
                    <p className="mt-3 text-sm leading-6 text-[var(--sutra-muted)]">Choose Yes or No based on your usual routine. Your score updates automatically.</p>
                    <div className="mt-6 flex items-center justify-between border border-[var(--sutra-border)] bg-[var(--sutra-pale-sage)] px-4 py-3">
                      <span className="text-sm font-medium text-[var(--sutra-muted)]">Current lifestyle score</span>
                      <span className="font-[var(--font-serif)] text-3xl text-[var(--sutra-teal)]">{lifestyleScore}<span className="text-base text-[var(--sutra-muted)]"> / 21</span></span>
                    </div>
                    <div className="mt-6 space-y-3">
                      {QUESTIONS.map((q, index) => {
                        const yesValue = index < 7 ? 0 : 1; const noValue = index < 7 ? 1 : 0;
                        const qText = q.split(" / ")[0]; const qHi = q.split(" / ").slice(1).join(" / ");
                        return (
                          <fieldset key={index} className="grid gap-4 border border-[var(--sutra-border)] bg-white px-4 py-4 sm:grid-cols-[minmax(0,1fr)_170px] sm:items-center">
                            <legend className="sr-only">Question {index + 1}</legend>
                            <div className="grid grid-cols-[30px_minmax(0,1fr)] gap-3">
                              <span className="pt-0.5 font-[var(--font-serif)] text-sm text-[var(--sutra-sand)]">{String(index + 1).padStart(2, "0")}</span>
                              <div><p className="text-sm font-medium leading-6 text-[var(--sutra-ink)]">{qText}</p>{qHi && <p className="mt-1 text-xs leading-5 text-[var(--sutra-muted)]">{qHi}</p>}</div>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              {[["Yes", yesValue], ["No", noValue]].map(([label, value]) => {
                                const selected = answers[index] === value;
                                return (
                                  <label key={String(label)} className="cursor-pointer">
                                    <input type="radio" name={`q-${index}`} className="peer sr-only" checked={selected} onChange={() => setAnswers((prev) => prev.map((a, i) => (i === index ? Number(value) : a)))} />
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
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--sutra-muted)]">Step 4 of 4</p>
                    <h2 className="mt-2 font-[var(--font-serif)] text-3xl sm:text-4xl">Review & save your report</h2>
                    <p className="mt-3 text-sm leading-6 text-[var(--sutra-muted)]">Check your details. When you save, a Patient ID and a text health report will be generated.</p>
                    <div className="mt-8 grid gap-6 lg:grid-cols-2">
                      <ReviewBlock title="Personal details">
                        <ReviewRow label="Name" value={form.fullName || "-"} /><ReviewRow label="Mobile" value={form.mobileNumber || "-"} />
                        <ReviewRow label="Age / Gender" value={`${form.age || "-"} / ${form.gender || "-"}`} />
                        <ReviewRow label="Location" value={form.location || "-"} /><ReviewRow label="Source" value={form.registrationSource} />
                      </ReviewBlock>
                      <ReviewBlock title="Health measurements">
                        <ReviewRow label="Blood pressure" value={form.systolicBp && form.diastolicBp ? `${form.systolicBp}/${form.diastolicBp} mmHg` : "-"} />
                        <ReviewRow label="Heart rate" value={form.heartRate ? `${form.heartRate} BPM` : "-"} />
                        <ReviewRow label="Temperature" value={form.bodyTemperature ? `${form.bodyTemperature} °F` : "-"} />
                        <ReviewRow label="Weight / Height" value={`${form.weightKg || "-"} kg / ${form.heightCm || "-"} cm`} />
                        <ReviewRow label="BMI" value={bmi !== null ? `${bmi.toFixed(2)} (${bmiCategory})` : "-"} />
                        <ReviewRow label="Blood sugar" value={form.bloodSugar || "-"} />
                        <ReviewRow label="Lifestyle score" value={`${lifestyleScore} / 21`} />
                      </ReviewBlock>
                    </div>
                    <div className="mt-6 grid gap-6 lg:grid-cols-2">
                      <ReviewBlock title="Health information">
                        <ReviewRow label="Existing conditions" value={form.existingHealthConditions || "-"} />
                        <ReviewRow label="Current symptoms" value={form.currentSymptoms || "-"} />
                        <ReviewRow label="Additional notes" value={form.additionalNotes || "-"} />
                      </ReviewBlock>
                      <div className="border border-[var(--sutra-border)] bg-[var(--sutra-pale-sage)] p-5">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--sutra-muted)]">Consent (required)</p>
                        <label className="mt-4 flex gap-3 text-sm leading-6 text-[var(--sutra-ink)]">
                          <input type="checkbox" checked={form.consentGiven} onChange={(e) => { setField("consentGiven", e.target.checked); touch("consentGiven"); }} className="mt-1 h-4 w-4 accent-[#173F35]" />
                          <span>I confirm the information I provided is accurate to the best of my knowledge, and I consent to Sutra Health storing it for health screening and follow-up.</span>
                        </label>
                        {touched.consentGiven && errors.consentGiven && <p className="mt-2 text-xs text-red-700">{errors.consentGiven}</p>}
                        <p className="mt-4 text-xs leading-5 text-[var(--sutra-muted)]">This report is for health screening support. It is not a medical diagnosis.</p>
                      </div>
                    </div>
                    {submitError && <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{submitError}</div>}
                  </div>
                )}

                <div className="mt-8 flex flex-col gap-3 border-t border-[var(--sutra-border)] pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <button type="button" onClick={goBack} disabled={step === 1 || submitting} className="inline-flex min-h-11 items-center justify-center border border-[var(--sutra-border-strong)] px-5 py-3 text-sm font-medium text-[var(--sutra-ink)] disabled:opacity-40">Back</button>
                  {step < 4 ? (
                    <button type="button" onClick={goNext} className="inline-flex min-h-11 items-center justify-center bg-[var(--sutra-teal)] px-6 py-3 text-sm font-semibold text-white hover:bg-[var(--sutra-teal-hover)]">Continue <span aria-hidden="true" className="ml-2">→</span></button>
                  ) : (
                    <button type="button" onClick={handleSubmit} disabled={submitting} className="inline-flex min-h-11 items-center justify-center bg-[var(--sutra-teal)] px-6 py-3 text-sm font-semibold text-white hover:bg-[var(--sutra-teal-hover)] disabled:opacity-60">{submitting ? "Saving report..." : "Save & generate report"}</button>
                  )}
                </div>
              </div>
            )}

            {result && (
              <div id="report-result" className="mt-8 scroll-mt-24 border border-[var(--sutra-border-strong)] bg-white p-5 sm:p-8">
                <div className="flex flex-col gap-4 border-b border-[var(--sutra-border)] pb-6 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#2F7A5E]">Registration successful</p>
                    <h2 className="mt-2 font-[var(--font-serif)] text-3xl sm:text-4xl text-[var(--sutra-ink)]">Your health report is ready</h2>
                    <p className="mt-2 text-sm text-[var(--sutra-muted)]">Your details were saved securely. You can share the report on WhatsApp or copy it.</p>
                  </div>
                  <div className="border border-[var(--sutra-border)] bg-[var(--sutra-pale-sage)] px-4 py-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sutra-muted)]">Patient ID</p>
                    <p className="mt-1 font-[var(--font-serif)] text-2xl text-[var(--sutra-teal)]">{result.patientCode}</p>
                  </div>
                </div>
                <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--sutra-muted)]">Complete health report</p>
                    <textarea readOnly value={result.reportText} className="mt-3 min-h-[420px] w-full rounded-none border border-[var(--sutra-border-strong)] bg-[#FCFCFA] p-4 font-mono text-[13px] leading-6 text-[var(--sutra-ink)] outline-none" aria-label="Health report text" />
                    <p className="mt-3 text-xs leading-5 text-[var(--sutra-muted)]">Review the message before sending. WhatsApp will open with this report pre-filled — you must press Send yourself.</p>
                  </div>
                  <div className="space-y-3">
                    <button type="button" onClick={handleWhatsAppShare} className="inline-flex min-h-12 w-full items-center justify-center bg-[#1F8F5F] px-5 py-3 text-sm font-semibold text-white hover:bg-[#18734C]">Share on WhatsApp</button>
                    <button type="button" onClick={handleCopy} className="inline-flex min-h-12 w-full items-center justify-center border border-[var(--sutra-border-strong)] bg-white px-5 py-3 text-sm font-semibold text-[var(--sutra-ink)] hover:bg-[var(--sutra-pale-sage)]">{copied ? "Copied" : "Copy report"}</button>
                    <button type="button" onClick={startEdit} className="inline-flex min-h-12 w-full items-center justify-center border border-[var(--sutra-border-strong)] bg-white px-5 py-3 text-sm font-medium text-[var(--sutra-ink)] hover:bg-[var(--sutra-pale-sage)]">Edit details</button>
                    <div className="border border-[var(--sutra-border)] bg-[var(--sutra-pale-sage)] p-4 text-xs leading-5 text-[var(--sutra-muted)]">
                      <p className="font-semibold text-[var(--sutra-ink)]">Privacy</p>
                      <p className="mt-1">No private report link is created. The report is shared only as text when you choose to send it.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <p className="mt-6 text-xs leading-5 text-[var(--sutra-muted)]">This tool is for health screening and self-reflection. It is not a diagnosis or medical advice.</p>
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
function textAreaClass() { return "mt-2 w-full border border-[var(--sutra-border-strong)] bg-white px-4 py-3 text-[15px] text-[var(--sutra-ink)] outline-none transition-colors placeholder:text-[var(--sutra-muted)] focus:border-[var(--sutra-teal)]"; }
