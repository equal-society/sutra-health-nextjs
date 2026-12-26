import { supabase, requireSupabase } from "../lib/supabase.js";
import { buildLifestyleReport } from "../report/report-builder.js";
import { buildLifestyleReportText } from "../report/report-text.js";
import { storedPointsToAnswers } from "../report/lifestyle-report.js";
import {
  normalizeWhatsAppRecipient,
  sendWhatsAppReportText,
} from "../lib/whatsappDelivery.js";

/**
 * POST /api/whatsapp/click
 * Records a WhatsApp button click (page URL + timestamp). No phone number.
 */
export async function trackWhatsAppClick(req, res) {
  try {
    if (!requireSupabase(res)) return;

    const { pageUrl, referrer } = req.body ?? {};
    const safePageUrl = typeof pageUrl === "string" ? pageUrl.slice(0, 2000) : null;
    const safeReferrer = typeof referrer === "string" ? referrer.slice(0, 2000) : null;
    const userAgent = (req.get("user-agent") || "").slice(0, 500);

    const { error } = await supabase.from("whatsapp_clicks").insert({
      page_url: safePageUrl,
      referrer: safeReferrer,
      user_agent: userAgent || null,
      clicked_at: new Date().toISOString(),
    });

    if (error) {
      console.error("whatsapp_clicks insert error:", error);
      // Don't block the user opening WhatsApp because tracking failed.
      return res.status(202).json({ success: false, tracked: false });
    }

    return res.status(201).json({ success: true, tracked: true });
  } catch (err) {
    console.error("trackWhatsAppClick error:", err);
    return res.status(202).json({ success: false, tracked: false });
  }
}

function cleanText(value, max = 120) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function normalizePatientJoin(value) {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function lookupMobile(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

/**
 * POST /api/whatsapp/send-report (admin)
 * Rebuilds the dynamic report from the latest saved assessment responses and
 * sends it to the patient's registered WhatsApp number on file.
 * Body: { assessmentId } or { patientCode } or { mobileNumber }
 */
export async function sendHealthReportWhatsApp(req, res, next) {
  try {
    if (!requireSupabase(res)) return;

    const body = req.body ?? {};
    const assessmentId = cleanText(body.assessmentId, 80);
    const patientCode = cleanText(body.patientCode, 40);
    const mobileNumber = lookupMobile(cleanText(body.mobileNumber, 30));

    if (!assessmentId && !patientCode && !mobileNumber) {
      return res.status(400).json({
        success: false,
        error: "Provide an assessmentId, patientCode or mobileNumber.",
      });
    }

    let query = supabase
      .from("health_records")
      .select(
        "id, created_at, systolic_bp, diastolic_bp, heart_rate, weight_kg, height_cm, bmi, blood_sugar, existing_health_conditions, current_symptoms, additional_notes, lifestyle_answers, report_text, patients!inner(id, patient_code, full_name, mobile_number, age, gender)"
      );

    if (assessmentId) {
      query = query.eq("id", assessmentId);
    } else if (patientCode) {
      query = query.eq("patients.patient_code", patientCode.toUpperCase());
    } else {
      query = query.eq("patients.mobile_number", mobileNumber);
    }

    const { data, error } = await query.order("created_at", { ascending: false }).limit(1);
    if (error) throw error;

    const row = (data || [])[0];
    if (!row) {
      return res.status(404).json({ success: false, error: "No saved assessment was found for this patient." });
    }

    const patient = normalizePatientJoin(row.patients);
    if (!patient) {
      return res.status(422).json({ success: false, error: "The patient record for this assessment is missing." });
    }

    const answers = storedPointsToAnswers(row.lifestyle_answers);
    if (!answers) {
      return res.status(422).json({
        success: false,
        error:
          "This assessment does not have all 21 lifestyle answers saved, so the report cannot be generated.",
      });
    }

    const language = (row.report_text || "").includes("रोगी की जानकारी") ? "hi" : "en";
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
      return res.status(422).json({
        success: false,
        error: "The patient's mobile number is not valid for WhatsApp delivery.",
      });
    }

    const delivery = await sendWhatsAppReportText(recipient, reportText);
    if (!delivery.ok) {
      return res.status(delivery.httpStatus).json({
        success: false,
        code: delivery.code,
        error: delivery.error,
        sentParts: delivery.sentParts,
      });
    }

    return res.json({
      success: true,
      sent: true,
      to: recipient,
      parts: delivery.messageIds.length,
      messageIds: delivery.messageIds,
      assessmentId: row.id,
      language,
    });
  } catch (err) {
    console.error("sendHealthReportWhatsApp error:", err);
    next(err);
  }
}
