import { randomInt } from "node:crypto";
import "dotenv/config";
import { supabase } from "../src/lib/supabase.js";
import { buildLifestyleReport } from "../src/report/report-builder.js";
import { buildLifestyleReportText } from "../src/report/report-text.js";
import { storedPointsToAnswers } from "../src/report/lifestyle-report.js";

/**
 * Older website submissions reused one patient row (and one Patient ID) when
 * the same name + mobile submitted multiple assessments. This script splits
 * those records so every health record has its own patient row and a unique
 * HLT-xxxxxx Patient ID, then rebuilds the stored report text with the new ID.
 *
 * Run from backend/: node scripts/split-shared-patient-records.mjs [--dry-run]
 */
const dryRun = process.argv.includes("--dry-run");

if (!supabase) {
  console.error("Supabase is not configured in backend/.env");
  process.exit(1);
}

function makePatientCode() {
  return `HLT-${randomInt(100000, 1000000)}`;
}

function normalizePatient(value) {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

const { data: recordRows, error: recordError } = await supabase
  .from("health_records")
  .select(
    "id, created_at, systolic_bp, diastolic_bp, heart_rate, weight_kg, height_cm, bmi, blood_sugar, existing_health_conditions, current_symptoms, additional_notes, lifestyle_answers, report_text, patient_id, patients!inner(id, patient_code, full_name, mobile_number, age, gender, location, registration_source, created_at)",
  )
  .order("created_at", { ascending: true });

if (recordError) {
  console.error("Failed to load health records:", recordError.message);
  process.exit(1);
}

const { data: patientRows, error: patientError } = await supabase
  .from("patients")
  .select(
    "id, patient_code, full_name, mobile_number, age, gender, location, registration_source, created_at",
  );

if (patientError) {
  console.error("Failed to load patients:", patientError.message);
  process.exit(1);
}

const usedCodes = new Set((patientRows || []).map((p) => p.patient_code));
const recordsByPatient = new Map();

for (const row of recordRows || []) {
  if (!recordsByPatient.has(row.patient_id)) recordsByPatient.set(row.patient_id, []);
  recordsByPatient.get(row.patient_id).push(row);
}

const sharedGroups = [...recordsByPatient.entries()].filter(
  ([, rows]) => rows.length > 1,
);
const toSplit = sharedGroups.reduce((total, [, rows]) => total + rows.length - 1, 0);

if (sharedGroups.length === 0) {
  console.log("All health records already have unique Patient IDs.");
  process.exit(0);
}

console.log(
  `${dryRun ? "[dry-run] " : ""}Found ${sharedGroups.length} shared Patient ID(s) across ${toSplit} record(s).`,
);

async function createUniquePatient(patient) {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const code = makePatientCode();
    if (usedCodes.has(code)) continue;

    const { data, error } = await supabase
      .from("patients")
      .insert({
        patient_code: code,
        full_name: patient.full_name,
        mobile_number: patient.mobile_number,
        age: patient.age,
        gender: patient.gender,
        location: patient.location,
        registration_source: patient.registration_source,
        created_at: patient.created_at,
      })
      .select(
        "id, patient_code, full_name, mobile_number, age, gender, location, registration_source, created_at",
      )
      .single();

    if (!error && data) {
      usedCodes.add(code);
      return data;
    }
    if (error?.code === "23505" && error.message?.includes("patient_code")) continue;
    throw error;
  }
  throw new Error("Could not generate a unique Patient ID after multiple attempts.");
}

let splitCount = 0;
let skipped = 0;

for (const [patientId, rows] of sharedGroups) {
  const originalPatient = normalizePatient(rows[0].patients);
  if (!originalPatient) {
    console.error(`Skipping patient ${patientId}: missing patient row.`);
    skipped += rows.length - 1;
    continue;
  }

  // Keep the original patient row and Patient ID on the earliest record;
  // assign a fresh patient row + ID to every later record.
  for (const row of rows.slice(1)) {
    const answers = storedPointsToAnswers(
      Array.isArray(row.lifestyle_answers)
        ? row.lifestyle_answers.map((v) => (Number(v) ? 1 : 0))
        : null,
    );
    if (!answers) {
      console.error(`Skipping record ${row.id}: invalid lifestyle_answers.`);
      skipped += 1;
      continue;
    }

    if (dryRun) {
      console.log(
        `[dry-run] would split record ${row.id} (${row.created_at}) from ${originalPatient.patient_code}`,
      );
      splitCount += 1;
      continue;
    }

    const newPatient = await createUniquePatient({
      ...originalPatient,
      created_at: row.created_at || originalPatient.created_at,
    });

    const existingText = row.report_text || "";
    const language = /[\u0900-\u097F]/.test(existingText) ? "hi" : "en";
    const report = buildLifestyleReport({
      answers,
      language,
      patient: {
        name: newPatient.full_name,
        age: newPatient.age,
        gender: newPatient.gender,
        patientCode: newPatient.patient_code,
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

    const { error: consentError } = await supabase
      .from("health_consents")
      .update({ patient_id: newPatient.id })
      .eq("health_record_id", row.id);
    if (consentError) {
      await supabase.from("patients").delete().eq("id", newPatient.id);
      throw consentError;
    }

    const { error: recordUpdateError } = await supabase
      .from("health_records")
      .update({ patient_id: newPatient.id, report_text: reportText })
      .eq("id", row.id);
    if (recordUpdateError) {
      await supabase
        .from("health_consents")
        .update({ patient_id: patientId })
        .eq("health_record_id", row.id);
      await supabase.from("patients").delete().eq("id", newPatient.id);
      throw recordUpdateError;
    }

    console.log(
      `Assigned ${newPatient.patient_code} to record ${row.id} (${row.created_at}); was ${originalPatient.patient_code}`,
    );
    splitCount += 1;
  }
}

console.log(
  `${dryRun ? "[dry-run] " : ""}Split ${splitCount} record(s)${skipped > 0 ? `, skipped ${skipped}` : ""}.`,
);
if (skipped > 0) process.exitCode = 1;
