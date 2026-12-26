import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { storedPointsToAnswers, type ReportLanguage } from "@/lib/lifestyle-report";
import { buildLifestyleReport } from "@/lib/report-builder";
import { buildLifestyleReportText } from "@/lib/report-text";
import {
  normalizeWhatsAppRecipient,
  sendWhatsAppReportText,
} from "@/lib/whatsapp-delivery";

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

type PatientJoin = {
  id: string;
  patient_code: string;
  full_name: string;
  mobile_number: string;
  age: number | null;
  gender: string | null;
};

type RecordJoinRow = {
  id: string;
  created_at: string;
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
  lifestyle_answers: number[] | string | null;
  report_text: string | null;
  patients: PatientJoin | PatientJoin[] | null;
};

function jsonError(message: string, status = 400, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ success: false, error: message, ...extra }, { status });
}

function cleanText(value: unknown, max = 120): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function normalizePatient(value: RecordJoinRow["patients"]): PatientJoin | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function lookupMobile(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

function detectReportLanguage(reportText: string | null | undefined): ReportLanguage {
  // Same language marker used by the report itself/admin viewer. Hindi reports
  // contain the localised Patient Information heading.
  return (reportText || "").includes("रोगी की जानकारी") ? "hi" : "en";
}

/**
 * POST /api/health-screenings/whatsapp
 *
 * Rebuilds the patient's report from their latest saved assessment responses
 * (same dynamic report builder used by the website) and sends it to the
 * patient's WhatsApp number on file. The destination number is never accepted
 * from the request body.
 *
 * Body: { assessmentId } or { patientCode } or { mobileNumber }
 */
export async function POST(request: NextRequest) {
  if (!supabase) {
    return jsonError("The report service is not configured on the server.", 500);
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return jsonError("Invalid request data.");
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return jsonError("Invalid request data.");
  }

  const assessmentId = cleanText(body.assessmentId, 80);
  const patientCode = cleanText(body.patientCode, 40);
  const mobileInput = cleanText(body.mobileNumber, 30);
  const mobile = mobileInput ? lookupMobile(mobileInput) : "";

  if (!assessmentId && !patientCode && !mobile) {
    return jsonError("Provide an assessmentId, patientCode or mobileNumber.", 400);
  }

  try {
    let query = supabase
      .from("health_records")
      .select(
        "id, created_at, systolic_bp, diastolic_bp, heart_rate, weight_kg, height_cm, bmi, blood_sugar, existing_health_conditions, current_symptoms, additional_notes, lifestyle_answers, report_text, patients!inner(id, patient_code, full_name, mobile_number, age, gender)",
      );

    if (assessmentId) {
      query = query.eq("id", assessmentId);
    } else if (patientCode) {
      query = query.eq("patients.patient_code", patientCode.toUpperCase());
    } else {
      query = query.eq("patients.mobile_number", mobile);
    }

    const { data, error } = await query
      .order("created_at", { ascending: false })
      .limit(1);
    if (error) throw error;

    const row = ((data || []) as RecordJoinRow[])[0];
    if (!row) {
      return jsonError("No saved assessment was found for this patient.", 404);
    }

    const patient = normalizePatient(row.patients);
    if (!patient) {
      return jsonError("The patient record for this assessment is missing.", 422);
    }

    const answers = storedPointsToAnswers(row.lifestyle_answers);
    if (!answers) {
      return jsonError(
        "This assessment does not have all 21 lifestyle answers saved, so the report cannot be generated.",
        422,
      );
    }

    const language = detectReportLanguage(row.report_text);
    const report = buildLifestyleReport({
      answers,
      language,
      patient: {
        name: patient.full_name,
        age: patient.age ?? null,
        gender: patient.gender ?? null,
        patientCode: patient.patient_code,
        assessmentId: row.id,
        assessmentDate: row.created_at,
      },
      health: {
        systolicBp: row.systolic_bp,
        diastolicBp: row.diastolic_bp,
        heartRate: row.heart_rate,
        weightKg: row.weight_kg,
        heightCm: row.height_cm,
        bmi: row.bmi,
        bloodSugar: row.blood_sugar,
        existingHealthConditions: row.existing_health_conditions,
        currentSymptoms: row.current_symptoms,
        additionalNotes: row.additional_notes,
      },
    });
    const reportText = buildLifestyleReportText(report);

    const recipient = normalizeWhatsAppRecipient(patient.mobile_number);
    if (!recipient) {
      return jsonError(
        "The patient's mobile number is not valid for WhatsApp delivery.",
        422,
      );
    }

    const delivery = await sendWhatsAppReportText(recipient, reportText);
    if (!delivery.ok) {
      return NextResponse.json(
        {
          success: false,
          code: delivery.code,
          error: delivery.error,
          sentParts: delivery.sentParts,
        },
        { status: delivery.httpStatus, headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.json(
      {
        success: true,
        sent: true,
        to: recipient,
        parts: delivery.messageIds.length,
        messageIds: delivery.messageIds,
        assessmentId: row.id,
        language,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("sendHealthReportWhatsApp error:", error);
    return jsonError("Could not send the health report on WhatsApp. Please try again.", 500);
  }
}
