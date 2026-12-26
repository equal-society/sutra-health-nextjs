import "dotenv/config";
import { supabase } from "../src/lib/supabase.js";
import { buildLifestyleReport } from "../src/report/report-builder.js";
import { buildLifestyleReportText } from "../src/report/report-text.js";
import { storedPointsToAnswers } from "../src/report/lifestyle-report.js";

const dryRun = process.argv.includes("--dry-run");
const DYNAMIC_TITLE_EN = "*PERSONALIZED HEALTH & LIFESTYLE REPORT*";
const DYNAMIC_TITLE_HI = "*व्यक्तिगत स्वास्थ्य और जीवनशैली रिपोर्ट*";

if (!supabase) {
  console.error("Supabase is not configured in backend/.env");
  process.exit(1);
}

const { data, error } = await supabase
  .from("health_records")
  .select(
    "id, created_at, lifestyle_answers, report_text, patients!inner(full_name, age, gender, patient_code)",
  )
  .order("created_at", { ascending: true });

if (error) {
  console.error("Failed to load health records:", error);
  process.exit(1);
}

const rows = data || [];
let updated = 0;
let skipped = 0;
const failures = [];

for (const row of rows) {
  const existing = row.report_text || "";
  const alreadyDynamic =
    existing.startsWith(DYNAMIC_TITLE_EN) || existing.startsWith(DYNAMIC_TITLE_HI);
  if (alreadyDynamic) continue;

  const answers = storedPointsToAnswers(
    Array.isArray(row.lifestyle_answers)
      ? row.lifestyle_answers.map((v) => (Number(v) ? 1 : 0))
      : null,
  );
  if (!answers) {
    skipped += 1;
    failures.push({ id: row.id, reason: "missing/invalid lifestyle_answers" });
    continue;
  }

  const patient = Array.isArray(row.patients) ? row.patients[0] : row.patients;
  if (!patient) {
    skipped += 1;
    failures.push({ id: row.id, reason: "missing patient" });
    continue;
  }

  const language = /[\u0900-\u097F]/.test(existing) ? "hi" : "en";
  const report = buildLifestyleReport({
    answers,
    language,
    patient: {
      name: patient.full_name,
      age: patient.age,
      gender: patient.gender,
      patientCode: patient.patient_code,
      assessmentId: row.id,
      assessmentDate: row.created_at,
    },
  });
  const reportText = buildLifestyleReportText(report);

  if (dryRun) {
    console.log(`[dry-run] would update ${row.id} (${language}, ${reportText.length} chars)`);
    updated += 1;
    continue;
  }

  const { error: updateError } = await supabase
    .from("health_records")
    .update({ report_text: reportText })
    .eq("id", row.id);

  if (updateError) {
    skipped += 1;
    failures.push({ id: row.id, reason: updateError.message });
    continue;
  }
  updated += 1;
}

console.log(
  `${dryRun ? "[dry-run] " : ""}Updated ${updated} record(s), skipped ${skipped} record(s).`,
);
if (failures.length > 0) {
  console.log("Skipped details:", failures);
}
