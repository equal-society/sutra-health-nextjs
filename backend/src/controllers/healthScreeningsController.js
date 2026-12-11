import { supabase, requireSupabase } from "../lib/supabase.js";

function cleanText(value, max = 500) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function optionalText(value, max = 500) {
  const v = cleanText(value, max);
  return v || null;
}

function toNumber(value) {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function toInt(value) {
  const n = toNumber(value);
  return n === null ? null : Math.trunc(n);
}

function calcBmi(heightCm, weightKg) {
  if (!heightCm || !weightKg || heightCm <= 0 || weightKg <= 0) return null;
  const bmi = weightKg / (heightCm / 100) ** 2;
  return Math.round(bmi * 100) / 100;
}

function fmtDateTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", hour12: true });
}

function buildReport({ patientCode, patient, record, createdAt }) {
  const lines = [];
  lines.push("HEALTH SCREENING REPORT");
  lines.push("");
  lines.push(`Patient ID: ${patientCode}`);
  lines.push(`Name: ${patient.full_name}`);
  lines.push(`Age: ${patient.age}`);
  lines.push(`Gender: ${patient.gender}`);
  if (patient.location) lines.push(`Location: ${patient.location}`);
  lines.push("");
  lines.push("Health Measurements");
  lines.push(`- Blood Pressure: ${record.systolic_bp ?? "-"}${record.systolic_bp != null && record.diastolic_bp != null ? "/" + record.diastolic_bp : record.diastolic_bp != null ? "/" + record.diastolic_bp : ""} mmHg`);
  lines.push(`- Heart Rate: ${record.heart_rate ?? "-"} BPM`);
  lines.push(`- Temperature: ${record.body_temperature ?? "-"}°F`);
  lines.push(`- Weight: ${record.weight_kg ?? "-"} kg`);
  lines.push(`- Height: ${record.height_cm ?? "-"} cm`);
  lines.push(`- BMI: ${record.bmi ?? "-"}`);
  lines.push(`- Blood Sugar: ${record.blood_sugar || "-"}`);
  if (record.lifestyle_score !== null && record.lifestyle_score !== undefined) {
    lines.push(`- Lifestyle Assessment Score: ${record.lifestyle_score}/21`);
  }
  lines.push("");
  lines.push("Health Information");
  lines.push(`- Existing Health Conditions: ${record.existing_health_conditions || "-"}`);
  lines.push(`- Current Symptoms: ${record.current_symptoms || "-"}`);
  lines.push(`- Additional Notes: ${record.additional_notes || "-"}`);
  lines.push("");
  lines.push(`Report Date: ${fmtDateTime(createdAt)}`);
  lines.push("");
  lines.push("Disclaimer: This report contains recorded health measurements and is not a medical diagnosis. Please consult a qualified healthcare professional for interpretation.");
  return lines.join("\n");
}

function makePatientCode() {
  // Human-friendly unique-ish code; DB unique constraint is the real guard.
  const n = Math.floor(100000 + Math.random() * 900000);
  return `HLT-${n}`;
}

async function insertPatientWithUniqueCode(patientPayload) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const patient_code = makePatientCode();
    const { data, error } = await supabase
      .from("patients")
      .insert({ ...patientPayload, patient_code })
      .select("id, patient_code, full_name, mobile_number, age, gender, location, registration_source, created_at")
      .single();
    if (!error && data) return data;
    // 23505 = unique violation; retry with a new code
    if (error?.code === "23505") continue;
    throw error;
  }
  throw new Error("Could not generate a unique Patient ID. Please try again.");
}

// POST /api/health-screenings
export async function createHealthScreening(req, res, next) {
  try {
    if (!requireSupabase(res)) return;

    const body = req.body ?? {};
    const fullName = cleanText(body.fullName, 120);
    const mobileNumber = cleanText(body.mobileNumber, 30).replace(/[^\d+]/g, "");
    const age = toInt(body.age);
    const gender = cleanText(body.gender, 30);
    const location = optionalText(body.location, 120);
    const registrationSource = ["home", "chemist", "clinic", "website"].includes(body.registrationSource)
      ? body.registrationSource
      : "website";
    const consentGiven = body.consentGiven === true;

    const systolic = toInt(body.systolicBp);
    const diastolic = toInt(body.diastolicBp);
    const heartRate = toInt(body.heartRate);
    const temperature = toNumber(body.bodyTemperature);
    const weightKg = toNumber(body.weightKg);
    const heightCm = toNumber(body.heightCm);
    const bloodSugar = optionalText(body.bloodSugar, 60);
    const existingHealthConditions = optionalText(body.existingHealthConditions, 1000);
    const currentSymptoms = optionalText(body.currentSymptoms, 1000);
    const additionalNotes = optionalText(body.additionalNotes, 1000);
    const lifestyleScore = toInt(body.lifestyleScore);
    const lifestyleAnswers = Array.isArray(body.lifestyleAnswers) ? body.lifestyleAnswers.slice(0, 21).map((v) => (Number(v) ? 1 : 0)) : null;

    // Validation
    const errors = [];
    if (!fullName) errors.push("Full name is required.");
    if (!mobileNumber || mobileNumber.replace(/\D/g, "").length < 8) errors.push("A valid mobile number is required.");
    if (age === null || age < 1 || age > 120) errors.push("A valid age is required.");
    if (!gender) errors.push("Gender is required.");
    if (!consentGiven) errors.push("Patient consent is required before saving the report.");

    if (systolic !== null && (systolic < 70 || systolic > 250)) errors.push("Systolic BP must be between 70 and 250.");
    if (diastolic !== null && (diastolic < 40 || diastolic > 150)) errors.push("Diastolic BP must be between 40 and 150.");
    if (systolic !== null && diastolic !== null && systolic <= diastolic) errors.push("Systolic BP should be higher than diastolic BP.");
    if (heartRate !== null && (heartRate < 30 || heartRate > 220)) errors.push("Heart rate must be between 30 and 220.");
    if (temperature !== null && (temperature < 90 || temperature > 110)) errors.push("Body temperature must be between 90 and 110 °F.");
    if (weightKg !== null && (weightKg < 10 || weightKg > 300)) errors.push("Weight must be between 10 and 300 kg.");
    if (heightCm !== null && (heightCm < 50 || heightCm > 250)) errors.push("Height must be between 50 and 250 cm.");
    if (lifestyleScore !== null && (lifestyleScore < 0 || lifestyleScore > 21)) errors.push("Lifestyle score must be between 0 and 21.");
    if (lifestyleAnswers && lifestyleAnswers.length !== 21) errors.push("Lifestyle answers must contain 21 values.");

    if (errors.length > 0) {
      return res.status(400).json({ success: false, error: errors[0], errors });
    }

    const bmi = calcBmi(heightCm, weightKg);
    const createdAt = new Date().toISOString();

    const patient = await insertPatientWithUniqueCode({
      full_name: fullName,
      mobile_number: mobileNumber,
      age,
      gender,
      location,
      registration_source: registrationSource,
    });

    const recordPayload = {
      patient_id: patient.id,
      systolic_bp: systolic,
      diastolic_bp: diastolic,
      heart_rate: heartRate,
      body_temperature: temperature,
      weight_kg: weightKg,
      height_cm: heightCm,
      bmi,
      blood_sugar: bloodSugar,
      existing_health_conditions: existingHealthConditions,
      current_symptoms: currentSymptoms,
      additional_notes: additionalNotes,
      lifestyle_score: lifestyleScore,
      lifestyle_answers: lifestyleAnswers,
      report_text: "",
    };

    const reportText = buildReport({
      patientCode: patient.patient_code,
      patient,
      record: recordPayload,
      createdAt,
    });
    recordPayload.report_text = reportText;

    const { data: record, error: recordError } = await supabase
      .from("health_records")
      .insert(recordPayload)
      .select("id, created_at")
      .single();
    if (recordError) throw recordError;

    const { error: consentError } = await supabase.from("health_consents").insert({
      patient_id: patient.id,
      health_record_id: record.id,
      consent_given: true,
      consent_text:
        "I confirm that the information I have provided is accurate to the best of my knowledge and I consent to its use for health screening and follow-up by Sutra Health.",
      user_agent: (req.get("user-agent") || "").slice(0, 500) || null,
    });
    if (consentError) throw consentError;

    return res.status(201).json({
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
        id: record.id,
        bmi,
        lifestyleScore,
        createdAt: record.created_at,
      },
      reportText,
    });
  } catch (err) {
    console.error("createHealthScreening error:", err);
    next(err);
  }
}

// GET /api/health-screenings (admin)
export async function listHealthScreenings(req, res, next) {
  try {
    if (!requireSupabase(res)) return;

    const search = cleanText(req.query.search, 80);
    const from = typeof req.query.from === "string" ? req.query.from : "";
    const to = typeof req.query.to === "string" ? req.query.to : "";
    const source = cleanText(req.query.source, 20);
    const format = cleanText(req.query.format, 10).toLowerCase();
    const limit = Math.min(200, Math.max(1, parseInt(String(req.query.limit || "50"), 10) || 50));
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const offset = (page - 1) * limit;

    let query = supabase
      .from("health_records")
      .select(
        "id, systolic_bp, diastolic_bp, heart_rate, body_temperature, weight_kg, height_cm, bmi, blood_sugar, existing_health_conditions, current_symptoms, additional_notes, lifestyle_score, report_text, created_at, patients!inner(id, patient_code, full_name, mobile_number, age, gender, location, registration_source, created_at)",
        { count: "exact" }
      )
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (source && ["home", "chemist", "clinic", "website"].includes(source)) {
      query = query.eq("patients.registration_source", source);
    }
    if (from) query = query.gte("created_at", from);
    if (to) query = query.lte("created_at", `${to}T23:59:59.999Z`);

    if (search) {
      // Search across common fields. PostgREST OR on joined table is limited; do two-step fallback.
      const s = `%${search}%`;
      // Try patient_code/mobile/name match via a filtered query on embedded resource.
      query = query.or(`patient_code.ilike.${s},full_name.ilike.${s},mobile_number.ilike.${s}`, { foreignTable: "patients" });
    }

    const { data, error, count } = await query;
    if (error) throw error;

    const rows = (data || []).map((r) => ({
      id: r.id,
      created_at: r.created_at,
      systolic_bp: r.systolic_bp,
      diastolic_bp: r.diastolic_bp,
      heart_rate: r.heart_rate,
      body_temperature: r.body_temperature,
      weight_kg: r.weight_kg,
      height_cm: r.height_cm,
      bmi: r.bmi,
      blood_sugar: r.blood_sugar,
      existing_health_conditions: r.existing_health_conditions,
      current_symptoms: r.current_symptoms,
      additional_notes: r.additional_notes,
      lifestyle_score: r.lifestyle_score,
      report_text: r.report_text,
      patient: r.patients,
    }));

    if (format === "csv") {
      const header = [
        "Patient ID","Name","Mobile","Age","Gender","Location","Source","Report Date",
        "Systolic BP","Diastolic BP","Heart Rate","Temperature","Weight (kg)","Height (cm)","BMI","Blood Sugar","Lifestyle Score","Conditions","Symptoms","Notes"
      ];
      const escape = (v) => {
        const s = v === null || v === undefined ? "" : String(v);
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const lines = [header.join(",")];
      for (const r of rows) {
        lines.push([
          r.patient?.patient_code, r.patient?.full_name, r.patient?.mobile_number, r.patient?.age, r.patient?.gender,
          r.patient?.location, r.patient?.registration_source, r.created_at,
          r.systolic_bp, r.diastolic_bp, r.heart_rate, r.body_temperature, r.weight_kg, r.height_cm, r.bmi, r.blood_sugar,
          r.lifestyle_score, r.existing_health_conditions, r.current_symptoms, r.additional_notes,
        ].map(escape).join(","));
      }
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", "attachment; filename=health-screenings.csv");
      return res.status(200).send(lines.join("\n"));
    }

    return res.json({
      success: true,
      records: rows,
      pagination: { page, limit, total: count ?? 0, totalPages: Math.ceil((count ?? 0) / limit) },
    });
  } catch (err) {
    console.error("listHealthScreenings error:", err);
    next(err);
  }
}
