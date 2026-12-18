import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  getLifestyleReportLines,
  type ReportLanguage,
} from "@/lib/lifestyle-report";

// Public assessment submissions are handled here, in the Next.js server, so the
// browser never needs to reach the separate Express backend (which can fail
// with "Failed to fetch" when it is not running or uses a localhost URL).
export const runtime = "nodejs";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const supabase =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
    : null;

type PatientRow = {
  id: string;
  patient_code: string;
  full_name: string;
  mobile_number: string;
  age: number;
  gender: string;
  location: string | null;
  registration_source: string;
  created_at: string;
};

type HealthRecordValues = {
  systolic_bp: number | null;
  diastolic_bp: number | null;
  heart_rate: number | null;
  weight_kg: number | null;
  height_cm: number | null;
  bmi: number | null;
  blood_sugar: string | null;
  existing_health_conditions: string | null;
  current_symptoms: string | null;
  additional_notes: string | null;
  lifestyle_score: number | null;
  lifestyle_answers: number[] | null;
  report_text: string;
};

function jsonError(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message }, { status });
}

function cleanText(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function optionalText(value: unknown, max = 500): string | null {
  return cleanText(value, max) || null;
}

function toNumber(value: unknown): number | null {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function toInt(value: unknown): number | null {
  const n = toNumber(value);
  return n === null ? null : Math.trunc(n);
}

function calcBmi(heightCm: number | null, weightKg: number | null): number | null {
  if (!heightCm || !weightKg || heightCm <= 0 || weightKg <= 0) return null;
  return Math.round((weightKg / (heightCm / 100) ** 2) * 100) / 100;
}

function fmtDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour12: true,
  });
}

function makePatientCode(): string {
  return `HLT-${Math.floor(100000 + Math.random() * 900000)}`;
}

async function insertPatientWithUniqueCode(payload: {
  full_name: string;
  mobile_number: string;
  age: number;
  gender: string;
  location: string | null;
  registration_source: string;
}): Promise<PatientRow> {
  if (!supabase) throw new Error("Supabase is not configured.");

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const { data, error } = await supabase
      .from("patients")
      .insert({ ...payload, patient_code: makePatientCode() })
      .select(
        "id, patient_code, full_name, mobile_number, age, gender, location, registration_source, created_at",
      )
      .single();

    if (!error && data) return data as PatientRow;
    // 23505 is a unique-constraint violation; try another patient code.
    if (error?.code !== "23505") throw error;
  }

  throw new Error("Could not generate a unique Patient ID. Please try again.");
}

function buildReport({
  patientCode,
  patient,
  record,
  createdAt,
  answers,
  language,
}: {
  patientCode: string;
  patient: PatientRow;
  record: HealthRecordValues;
  createdAt: string;
  answers: number[] | null;
  language: ReportLanguage;
}): string {
  const bp =
    record.systolic_bp !== null && record.diastolic_bp !== null
      ? `${record.systolic_bp}/${record.diastolic_bp}`
      : record.systolic_bp !== null
        ? `${record.systolic_bp}/-`
        : record.diastolic_bp !== null
          ? `-/${record.diastolic_bp}`
          : "-";

  const lines = [
    "HEALTH SCREENING REPORT",
    "",
    `Patient ID: ${patientCode}`,
    `Name: ${patient.full_name}`,
    `Age: ${patient.age}`,
    `Gender: ${patient.gender}`,
  ];

  if (patient.location) lines.push(`Location: ${patient.location}`);

  lines.push(
    "",
    "Health Measurements",
    `- Blood Pressure: ${bp} mmHg`,
    `- Heart Rate: ${record.heart_rate ?? "-"} BPM`,
    `- Weight: ${record.weight_kg ?? "-"} kg`,
    `- Height: ${record.height_cm ?? "-"} cm`,
    `- BMI: ${record.bmi ?? "-"}`,
  );

  if (record.lifestyle_score !== null) {
    lines.push(`- Lifestyle Assessment Score: ${record.lifestyle_score}/21`);
  }

  lines.push(...getLifestyleReportLines(answers, language));

  lines.push(
    "",
    `Report Date: ${fmtDateTime(createdAt)}`,
    "",
    "Disclaimer: This report contains recorded health measurements and is not a medical diagnosis. Please consult a qualified healthcare professional for interpretation.",
  );

  return lines.join("\n");
}

export async function POST(request: NextRequest) {
  if (!supabase) {
    return jsonError(
      "The report service is not configured on the server. Please contact support.",
      500,
    );
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return jsonError("Invalid report data.");
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return jsonError("Invalid report data.");
  }

  const fullName = cleanText(body.fullName, 120);
  const mobileNumber = cleanText(body.mobileNumber, 30).replace(/[^\d+]/g, "");
  const age = toInt(body.age);
  const gender = cleanText(body.gender, 30);
  const location = optionalText(body.location, 120);
  const consentGiven = body.consentGiven === true;

  const systolicBp = toInt(body.systolicBp);
  const diastolicBp = toInt(body.diastolicBp);
  const heartRate = toInt(body.heartRate);
  const weightKg = toNumber(body.weightKg);
  const heightCm = toNumber(body.heightCm);
  const lifestyleScore = toInt(body.lifestyleScore);
  const lifestyleAnswers = Array.isArray(body.lifestyleAnswers)
    ? body.lifestyleAnswers.slice(0, 21).map((value) => (Number(value) ? 1 : 0))
    : null;
  const language: ReportLanguage = body.language === "hi" ? "hi" : "en";

  const validationErrors: string[] = [];
  if (!fullName) validationErrors.push("Full name is required.");
  if (!mobileNumber || mobileNumber.replace(/\D/g, "").length < 8) {
    validationErrors.push("A valid mobile number is required.");
  }
  if (age === null || age < 1 || age > 120) {
    validationErrors.push("A valid age is required.");
  }
  if (!gender) validationErrors.push("Gender is required.");
  if (!consentGiven) {
    validationErrors.push("Patient consent is required before saving the report.");
  }
  if (systolicBp !== null && (systolicBp < 70 || systolicBp > 250)) {
    validationErrors.push("Systolic BP must be between 70 and 250.");
  }
  if (diastolicBp !== null && (diastolicBp < 40 || diastolicBp > 150)) {
    validationErrors.push("Diastolic BP must be between 40 and 150.");
  }
  if (systolicBp !== null && diastolicBp !== null && systolicBp <= diastolicBp) {
    validationErrors.push("Systolic BP should be higher than diastolic BP.");
  }
  if (heartRate !== null && (heartRate < 30 || heartRate > 220)) {
    validationErrors.push("Heart rate must be between 30 and 220.");
  }
  if (weightKg !== null && (weightKg < 10 || weightKg > 300)) {
    validationErrors.push("Weight must be between 10 and 300 kg.");
  }
  if (heightCm !== null && (heightCm < 50 || heightCm > 250)) {
    validationErrors.push("Height must be between 50 and 250 cm.");
  }
  if (lifestyleScore !== null && (lifestyleScore < 0 || lifestyleScore > 21)) {
    validationErrors.push("Lifestyle score must be between 0 and 21.");
  }
  if (lifestyleAnswers && lifestyleAnswers.length !== 21) {
    validationErrors.push("Lifestyle answers must contain 21 values.");
  }

  if (validationErrors.length > 0) {
    return NextResponse.json(
      { success: false, error: validationErrors[0], errors: validationErrors },
      { status: 400 },
    );
  }

  try {
    const createdAt = new Date().toISOString();
    const patient = await insertPatientWithUniqueCode({
      full_name: fullName,
      mobile_number: mobileNumber,
      age: age as number,
      gender,
      location,
      registration_source: "website",
    });

    const record: HealthRecordValues = {
      systolic_bp: systolicBp,
      diastolic_bp: diastolicBp,
      heart_rate: heartRate,
      weight_kg: weightKg,
      height_cm: heightCm,
      bmi: calcBmi(heightCm, weightKg),
      blood_sugar: optionalText(body.bloodSugar, 60),
      existing_health_conditions: optionalText(
        body.existingHealthConditions,
        1000,
      ),
      current_symptoms: optionalText(body.currentSymptoms, 1000),
      additional_notes: optionalText(body.additionalNotes, 1000),
      lifestyle_score: lifestyleScore,
      lifestyle_answers: lifestyleAnswers,
      report_text: "",
    };

    record.report_text = buildReport({
      patientCode: patient.patient_code,
      patient,
      record,
      createdAt,
      answers: lifestyleAnswers,
      language,
    });

    const { data: savedRecord, error: recordError } = await supabase
      .from("health_records")
      .insert({
        patient_id: patient.id,
        ...record,
      })
      .select("id, created_at")
      .single();

    if (recordError) throw recordError;

    const { error: consentError } = await supabase
      .from("health_consents")
      .insert({
        patient_id: patient.id,
        health_record_id: savedRecord.id,
        consent_given: true,
        consent_text:
          "I confirm that the information I have provided is accurate to the best of my knowledge and I consent to its use for health screening and follow-up by Sutra Health.",
        user_agent: (request.headers.get("user-agent") || "").slice(0, 500) || null,
      });

    if (consentError) throw consentError;

    return NextResponse.json(
      {
        success: true,
        patient: {
          id: patient.id,
          patientCode: patient.patient_code,
          fullName: patient.full_name,
          mobileNumber: patient.mobile_number,
          age: patient.age,
          gender: patient.gender,
          location: patient.location,
          registrationSource: patient.registration_source,
          createdAt: patient.created_at,
        },
        record: {
          id: savedRecord.id,
          bmi: record.bmi,
          lifestyleScore: record.lifestyle_score,
          createdAt: savedRecord.created_at,
        },
        reportText: record.report_text,
      },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("createHealthScreening error:", error);
    return jsonError("Could not save your health report. Please try again.", 500);
  }
}
