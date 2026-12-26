import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  answersToStoredPoints,
  calculateLifestyleScore,
  parseYesNoAnswers,
  storedPointsToAnswers,
  type ReportLanguage,
  type YesNo,
} from "@/lib/lifestyle-report";
import { buildLifestyleReport } from "@/lib/report-builder";
import { buildLifestyleReportText } from "@/lib/report-text";

// Public assessment submissions are handled here, in the Next.js server, so the
// browser never needs to reach the separate Express backend (which can fail
// with "Failed to fetch" when it is not running or uses a localhost URL).
export const runtime = "nodejs";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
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

function makePatientCode(): string {
  return `HLT-${Math.floor(100000 + Math.random() * 900000)}`;
}

async function findExistingPatient(fullName: string, mobileNumber: string): Promise<PatientRow | null> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase
    .from("patients")
    .select(
      "id, patient_code, full_name, mobile_number, age, gender, location, registration_source, created_at",
    )
    .eq("mobile_number", mobileNumber)
    .order("created_at", { ascending: false })
    .limit(25);
  if (error) throw error;

  const normalizedName = fullName.trim().toLowerCase();
  return (
    ((data || []) as PatientRow[]).find(
      (row) =>
        row.mobile_number.replace(/[^\d+]/g, "") === mobileNumber &&
        row.full_name.trim().toLowerCase() === normalizedName,
    ) ?? null
  );
}

async function getOrCreatePatient(payload: {
  full_name: string;
  mobile_number: string;
  age: number;
  gender: string;
  location: string | null;
  registration_source: string;
}): Promise<PatientRow> {
  const existing = await findExistingPatient(payload.full_name, payload.mobile_number);
  if (existing) {
    // Keep the patient's profile details current while preserving one patient
    // record (and Patient ID) across multiple assessment submissions.
    const patch: Partial<Pick<PatientRow, "full_name" | "age" | "gender" | "location">> = {};
    if (existing.full_name !== payload.full_name) patch.full_name = payload.full_name;
    if (existing.age !== payload.age) patch.age = payload.age;
    if (existing.gender !== payload.gender) patch.gender = payload.gender;
    if (payload.location && existing.location !== payload.location) {
      patch.location = payload.location;
    }
    if (!supabase) throw new Error("Supabase is not configured.");
    if (Object.keys(patch).length === 0) return existing;

    const { data, error } = await supabase
      .from("patients")
      .update(patch)
      .eq("id", existing.id)
      .select(
        "id, patient_code, full_name, mobile_number, age, gender, location, registration_source, created_at",
      )
      .single();
    if (error) throw error;
    return data as PatientRow;
  }
  return insertPatientWithUniqueCode(payload);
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

function getAllowedAdminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS || process.env.DOCTOR_EMAIL || "";
  return raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

async function requireAdmin(request: NextRequest) {
  const authorization = request.headers.get("authorization") ?? "";
  if (!authorization.toLowerCase().startsWith("bearer ")) {
    return { error: jsonError("Authentication required.", 401) as NextResponse };
  }
  if (!supabaseUrl || !supabasePublishableKey) {
    return { error: jsonError("Auth is not configured on the server.", 500) as NextResponse };
  }
  const token = authorization.slice(7).trim();
  const supabaseAuth = createClient(supabaseUrl, supabasePublishableKey);
  const { data: { user }, error } = await supabaseAuth.auth.getUser(token);
  if (error || !user) {
    return { error: jsonError("Invalid or expired session.", 401) as NextResponse };
  }
  const allowed = getAllowedAdminEmails();
  if (allowed.length === 0) {
    return { error: jsonError("Admin access is not configured on the server.", 500) as NextResponse };
  }
  const email = (user.email || "").toLowerCase().trim();
  if (!email || !allowed.includes(email)) {
    return { error: jsonError("You are not allowed to view health screenings.", 403) as NextResponse };
  }
  return { user: { id: user.id, email } };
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
  const mobileNumber = cleanText(body.mobileNumber, 30).replace(/\D/g, "");
  const age = toInt(body.age);
  const gender = cleanText(body.gender, 30);
  const location = optionalText(body.location, 120);
  const consentGiven = body.consentGiven === true;

  const systolicBp = toInt(body.systolicBp);
  const diastolicBp = toInt(body.diastolicBp);
  const heartRate = toInt(body.heartRate);
  const weightKg = toNumber(body.weightKg);
  const heightCm = toNumber(body.heightCm);
  const answers = parseYesNoAnswers(body.lifestyleAnswers);
  const language: ReportLanguage = body.language === "hi" ? "hi" : "en";

  const validationErrors: string[] = [];
  if (!fullName) validationErrors.push("Full name is required.");
  if (mobileNumber.length !== 10) {
    validationErrors.push("Mobile number must be 10 digits.");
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
  if (!answers) {
    validationErrors.push("Please answer all 21 lifestyle assessment questions with Yes or No.");
  }

  if (validationErrors.length > 0) {
    return NextResponse.json(
      { success: false, error: validationErrors[0], errors: validationErrors },
      { status: 400 },
    );
  }
  if (!answers) {
    return jsonError("Please answer all 21 lifestyle assessment questions with Yes or No.");
  }

  try {
    const createdAt = new Date().toISOString();
    const patient = await getOrCreatePatient({
      full_name: fullName,
      mobile_number: mobileNumber,
      age: age as number,
      gender,
      location,
      registration_source: "website",
    });

    const assessmentId = randomUUID();
    const scoredAnswers: YesNo[] = answers;
    const lifestyleScore = calculateLifestyleScore(scoredAnswers);
    const storedPoints = answersToStoredPoints(scoredAnswers);
    const bmi = calcBmi(heightCm, weightKg);
    const bloodSugar = optionalText(body.bloodSugar, 60);
    const existingHealthConditions = optionalText(
      body.existingHealthConditions,
      1000,
    );
    const currentSymptoms = optionalText(body.currentSymptoms, 1000);
    const additionalNotes = optionalText(body.additionalNotes, 1000);
    const report = buildLifestyleReport({
      answers: scoredAnswers,
      language,
      patient: {
        name: fullName,
        age: age as number,
        gender,
        patientCode: patient.patient_code,
        assessmentId,
        assessmentDate: createdAt,
      },
      health: {
        systolicBp,
        diastolicBp,
        heartRate,
        weightKg,
        heightCm,
        bmi,
        bloodSugar,
        existingHealthConditions,
        currentSymptoms,
        additionalNotes,
      },
    });
    const reportText = buildLifestyleReportText(report);

    const record: HealthRecordValues = {
      systolic_bp: systolicBp,
      diastolic_bp: diastolicBp,
      heart_rate: heartRate,
      weight_kg: weightKg,
      height_cm: heightCm,
      bmi,
      blood_sugar: bloodSugar,
      existing_health_conditions: existingHealthConditions,
      current_symptoms: currentSymptoms,
      additional_notes: additionalNotes,
      lifestyle_score: lifestyleScore,
      lifestyle_answers: storedPoints,
      report_text: reportText,
    };

    const { data: savedRecord, error: recordError } = await supabase
      .from("health_records")
      .insert({
        id: assessmentId,
        patient_id: patient.id,
        created_at: createdAt,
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
          fullName: fullName,
          mobileNumber: mobileNumber,
          age: age as number,
          gender,
          location: location ?? patient.location,
          registrationSource: patient.registration_source,
          createdAt: patient.created_at,
        },
        record: {
          id: savedRecord.id,
          bmi: record.bmi,
          lifestyleScore,
          lifestylePercentage: report.overall.percentage,
          lifestyleCategory: report.overall.categoryLabel,
          answers: scoredAnswers,
          createdAt: savedRecord.created_at ?? createdAt,
        },
        report,
        reportText,
      },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("createHealthScreening error:", error);
    return jsonError("Could not save your health report. Please try again.", 500);
  }
}

type PatientJoin = {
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

type RecordJoinRow = {
  id: string;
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
  lifestyle_answers: number[] | string | null;
  report_text: string;
  created_at: string;
  patients: PatientJoin | PatientJoin[] | null;
};

function normalizePatient(p: RecordJoinRow["patients"]): PatientJoin | null {
  if (!p) return null;
  return Array.isArray(p) ? (p[0] ?? null) : p;
}

function normalizeStoredPoints(value: RecordJoinRow["lifestyle_answers"]): number[] | null {
  if (Array.isArray(value)) return value.map((v) => (Number(v) ? 1 : 0));
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.map((v) => (Number(v) ? 1 : 0)) : null;
    } catch {
      return null;
    }
  }
  return null;
}

export async function GET(request: NextRequest) {
  if (!supabase) {
    return jsonError("The report service is not configured on the server.", 500);
  }

  const auth = await requireAdmin(request);
  if ("error" in auth) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const search = cleanText(searchParams.get("search"), 80);
    const from = cleanText(searchParams.get("from"), 30);
    const to = cleanText(searchParams.get("to"), 30);
    const source = cleanText(searchParams.get("source"), 20);
    const format = cleanText(searchParams.get("format"), 10).toLowerCase();
    const sort = cleanText(searchParams.get("sort"), 30) || "created_at";
    const order = searchParams.get("order") === "asc" ? "asc" : "desc";
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get("limit") || "50", 10) || 50));
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const offset = (page - 1) * limit;

    const sortMap: Record<string, { column: string; foreignTable?: string }> = {
      created_at: { column: "created_at" },
      patient_code: { column: "patient_code", foreignTable: "patients" },
      full_name: { column: "full_name", foreignTable: "patients" },
      mobile_number: { column: "mobile_number", foreignTable: "patients" },
      bmi: { column: "bmi" },
      lifestyle_score: { column: "lifestyle_score" },
    };
    const sortSpec = sortMap[sort] || sortMap.created_at;

    let query = supabase
      .from("health_records")
      .select(
        "id, systolic_bp, diastolic_bp, heart_rate, weight_kg, height_cm, bmi, blood_sugar, existing_health_conditions, current_symptoms, additional_notes, lifestyle_score, lifestyle_answers, report_text, created_at, patients!inner(id, patient_code, full_name, mobile_number, age, gender, location, registration_source, created_at)",
        { count: "exact" },
      )
      .order(sortSpec.column, { ascending: order === "asc", foreignTable: sortSpec.foreignTable })
      .range(offset, offset + limit - 1);

    if (source && ["home", "chemist", "clinic", "website"].includes(source)) {
      query = query.eq("patients.registration_source", source);
    }
    if (from) query = query.gte("created_at", `${from}T00:00:00.000Z`);
    if (to) query = query.lte("created_at", `${to}T23:59:59.999Z`);

    if (search) {
      const s = `%${search}%`;
      query = query.or(
        `patient_code.ilike.${s},full_name.ilike.${s},mobile_number.ilike.${s}`,
        { foreignTable: "patients" },
      );
    }

    const { data, error, count } = await query;
    if (error) throw error;

    const rows = ((data || []) as RecordJoinRow[]).map((r) => ({
      id: r.id,
      created_at: r.created_at,
      systolic_bp: r.systolic_bp,
      diastolic_bp: r.diastolic_bp,
      heart_rate: r.heart_rate,
      weight_kg: r.weight_kg,
      height_cm: r.height_cm,
      bmi: r.bmi,
      blood_sugar: r.blood_sugar,
      existing_health_conditions: r.existing_health_conditions,
      current_symptoms: r.current_symptoms,
      additional_notes: r.additional_notes,
      lifestyle_score: r.lifestyle_score,
      // Raw Yes/No answers for the admin UI and CSV export.
      lifestyle_answers: storedPointsToAnswers(normalizeStoredPoints(r.lifestyle_answers)),
      report_text: r.report_text,
      patient: normalizePatient(r.patients),
    }));

    if (format === "csv") {
      const header = [
        "Patient ID","Name","Mobile","Age","Gender","Location","Source","Report Date",
        "Systolic BP","Diastolic BP","Heart Rate","Weight (kg)","Height (cm)","BMI","Blood Sugar","Lifestyle Score","Lifestyle Answers","Conditions","Symptoms","Notes","Full Report",
      ];
      const escape = (v: unknown) => {
        const s = v === null || v === undefined ? "" : String(v);
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const lines = [header.join(",")];
      for (const r of rows) {
        lines.push([
          r.patient?.patient_code, r.patient?.full_name, r.patient?.mobile_number, r.patient?.age, r.patient?.gender,
          r.patient?.location, r.patient?.registration_source, r.created_at,
          r.systolic_bp, r.diastolic_bp, r.heart_rate, r.weight_kg, r.height_cm, r.bmi, r.blood_sugar,
          r.lifestyle_score,
          (r.lifestyle_answers || []).map((v) => (v ? "Yes" : "No")).join(" | "),
          r.existing_health_conditions, r.current_symptoms, r.additional_notes, r.report_text,
        ].map(escape).join(","));
      }
      return new NextResponse(lines.join("\n"), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": "attachment; filename=health-screenings.csv",
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json(
      {
        success: true,
        records: rows,
        pagination: {
          page,
          limit,
          total: count ?? 0,
          totalPages: Math.max(1, Math.ceil((count ?? 0) / limit)),
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("listHealthScreenings error:", error);
    return jsonError("Unable to load health screenings.", 500);
  }
}

