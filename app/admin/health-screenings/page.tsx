"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import LifestyleReportView from "@/components/assessment/LifestyleReportView";
import { getSupabaseBrowser } from "@/lib/whatsapp-admin";
import { getErrorMessage } from "@/lib/errors";
import {
  getAnswerStatus,
  parseYesNoAnswers,
  type ReportLanguage,
} from "@/lib/lifestyle-report";
import { buildLifestyleReport } from "@/lib/report-builder";
import {
  downloadLifestyleReportPdf,
  printLifestyleReport,
} from "@/lib/lifestyle-report-pdf";
import { LIFESTYLE_QUESTIONS } from "@/lib/lifestyle-questions";

type Patient = {
  patient_code: string;
  full_name: string;
  mobile_number: string;
  age: number;
  gender: string;
  location?: string | null;
  registration_source: string;
};

type RecordRow = {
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
  lifestyle_score: number | null;
  lifestyle_answers: number[] | null;
  report_text: string;
  patient: Patient | null;
};

type Pagination = { page: number; limit: number; total: number; totalPages: number };

function fmt(v?: string | null) {
  if (!v) return "-";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toLocaleString("en-IN");
}

function fmtBp(s: number | null, d: number | null) {
  if (s == null && d == null) return "-";
  return `${s ?? "-"}/${d ?? "-"} mmHg`;
}

const ANSWER_STATUS_LABEL = {
  green: "Healthy",
  yellow: "Moderate risk",
  red: "High priority",
} as const;

async function adminApiFetch(path: string, init: RequestInit = {}) {
  const supabase = getSupabaseBrowser();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Not signed in.");

  const headers = new Headers(init.headers || {});
  headers.set("Authorization", `Bearer ${token}`);
  if (!headers.has("Content-Type") && init.body) headers.set("Content-Type", "application/json");

  const res = await fetch(path, { ...init, headers, cache: "no-store" });
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.success === false) {
    throw new Error(json?.error || `Request failed (${res.status})`);
  }
  return json;
}

export default function AdminHealthScreeningsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<RecordRow[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [source, setSource] = useState("");
  const [sort, setSort] = useState("created_at");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<RecordRow | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [actionError, setActionError] = useState("");
  const [whatsappNotice, setWhatsappNotice] = useState("");
  const reportRef = useRef<HTMLDivElement | null>(null);

  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (search.trim()) p.set("search", search.trim());
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    if (source) p.set("source", source);
    p.set("sort", sort);
    p.set("order", order);
    p.set("page", String(page));
    p.set("limit", "25");
    return p.toString();
  }, [search, from, to, source, sort, order, page]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const supabase = getSupabaseBrowser();
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        router.replace("/admin/whatsapp/login");
        return;
      }
      const res = await adminApiFetch(`/api/health-screenings?${query}`);
      setRows(res.records || []);
      setPagination(res.pagination || { page: 1, limit: 25, total: 0, totalPages: 1 });
    } catch (err: unknown) {
      const msg = getErrorMessage(err, "Failed to load records.");
      setError(msg);
      if (msg.toLowerCase().includes("not signed in") || msg.toLowerCase().includes("invalid or expired session")) {
        router.replace("/admin/whatsapp/login");
      }
    } finally {
      setLoading(false);
    }
  }, [query, router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async load sets state for filter changes
    load();
  }, [load]);

  useEffect(() => {
    if (selected && reportRef.current) {
      reportRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [selected]);

  const selectedReport = useMemo(() => {
    if (!selected) return null;
    const answers = parseYesNoAnswers(selected.lifestyle_answers);
    if (!answers) return null;
    // Preserve the language used when the report was originally generated by
    // checking its localized section heading (not patient-entered text).
    const language: ReportLanguage = (selected.report_text || "").includes("रोगी की जानकारी")
      ? "hi"
      : "en";
    return buildLifestyleReport({
      answers,
      language,
      patient: {
        name: selected.patient?.full_name || "Unknown patient",
        age: selected.patient?.age ?? null,
        gender: selected.patient?.gender ?? null,
        patientCode: selected.patient?.patient_code || "-",
        assessmentId: selected.id,
        assessmentDate: selected.created_at,
      },
      health: {
        systolicBp: selected.systolic_bp,
        diastolicBp: selected.diastolic_bp,
        heartRate: selected.heart_rate,
        weightKg: selected.weight_kg,
        heightCm: selected.height_cm,
        bmi: selected.bmi,
        bloodSugar: selected.blood_sugar,
        existingHealthConditions: selected.existing_health_conditions,
        currentSymptoms: selected.current_symptoms,
        additionalNotes: selected.additional_notes,
      },
    });
  }, [selected]);

  function selectRecord(row: RecordRow) {
    setActionError("");
    setWhatsappNotice("");
    setSelected(row);
  }

  async function handleSelectedWhatsApp() {
    if (!selected || sendingWhatsApp) return;
    setActionError("");
    setWhatsappNotice("");
    setSendingWhatsApp(true);
    try {
      const result = await adminApiFetch("/api/health-screenings/whatsapp", {
        method: "POST",
        body: JSON.stringify({ assessmentId: selected.id }),
      });
      setWhatsappNotice(
        `Report sent on WhatsApp to ${result.to || selected.patient?.mobile_number || "patient"} (${Number(result.parts) || 1} message(s)).`,
      );
    } catch (err: unknown) {
      setActionError(
        getErrorMessage(err, "Could not send the health report on WhatsApp. Please try again."),
      );
    } finally {
      setSendingWhatsApp(false);
    }
  }

  async function handleSelectedPdf() {
    if (!selectedReport || downloadingPdf) return;
    setActionError("");
    setDownloadingPdf(true);
    try {
      await downloadLifestyleReportPdf(selectedReport);
    } catch (err: unknown) {
      console.error("Admin PDF generation error:", err);
      setActionError(getErrorMessage(err, "Could not generate PDF. Please try again."));
    } finally {
      setDownloadingPdf(false);
    }
  }

  function handleSelectedPrint() {
    if (!selectedReport) return;
    setActionError("");
    try {
      printLifestyleReport(selectedReport);
    } catch (err: unknown) {
      console.error("Admin print error:", err);
      setActionError(
        getErrorMessage(
          err,
          "Could not open the print window. Please allow pop-ups and try again.",
        ),
      );
    }
  }

  function applySearch() {
    setPage(1);
    setSearch(searchInput);
  }

  function toggleSort(next: string) {
    if (sort === next) {
      setOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSort(next);
      setOrder(next === "created_at" ? "desc" : "asc");
    }
    setPage(1);
  }

  async function signOut() {
    const supabase = getSupabaseBrowser();
    await supabase.auth.signOut();
    router.replace("/admin/whatsapp/login");
  }

  async function exportCsv() {
    try {
      const supabase = getSupabaseBrowser();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Not signed in.");
      const res = await fetch(`/api/health-screenings?${query}&format=csv`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        throw new Error(j?.error || "Export failed.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "health-screenings.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Export failed."));
    }
  }

  const todayCount = rows.filter((r) => new Date(r.created_at).toDateString() === new Date().toDateString()).length;
  const sortMark = (key: string) => (sort === key ? (order === "asc" ? " ↑" : " ↓") : "");

  return (
    <main className="min-h-screen bg-[#FAF8F1] text-[#173F35]">
      <header className="border-b border-[#E5E8E1] bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#65736D]">Admin</p>
            <h1 className="text-2xl font-bold">Health Screening Records</h1>
            <p className="text-sm text-[#687A73] mt-1">Patient registrations and health reports saved from the assessment form.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="/admin/whatsapp" className="rounded-xl border border-[#D9DED7] px-4 py-2 text-sm font-medium hover:bg-[#F1F4ED]">WhatsApp Dashboard</a>
            <button onClick={load} className="rounded-xl border border-[#D9DED7] px-4 py-2 text-sm font-medium hover:bg-[#F1F4ED]">Refresh</button>
            <button onClick={exportCsv} className="rounded-xl bg-[#173F35] px-4 py-2 text-sm font-semibold text-white hover:opacity-90">Export CSV</button>
            <button onClick={() => window.print()} className="rounded-xl border border-[#D9DED7] px-4 py-2 text-sm font-medium hover:bg-[#F1F4ED]">Print page</button>
            <button onClick={signOut} className="rounded-xl border border-[#D9DED7] px-4 py-2 text-sm font-medium hover:bg-[#F1F4ED]">Sign out</button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {error && <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Stat label="Total registrations" value={loading ? "…" : pagination.total} />
          <Stat label="Today's (this page)" value={loading ? "…" : todayCount} />
          <Stat label="Showing" value={loading ? "…" : rows.length} />
        </div>

        <div className="mt-8 rounded-2xl border border-[#E5E8E1] bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="text-lg font-semibold">Patients</h2>
              <p className="text-sm text-[#687A73]">Search by name, mobile number, or Patient ID.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
              <label className="text-sm">
                <span className="block text-[#687A73] mb-1">Search</span>
                <div className="flex gap-2">
                  <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && applySearch()} placeholder="Name / mobile / HLT-..." className="h-10 w-full sm:w-56 rounded-lg border border-[#D9DED7] px-3 outline-none focus:border-[#173F35]" />
                  <button onClick={applySearch} className="h-10 rounded-lg border border-[#D9DED7] px-3 text-sm hover:bg-[#F7F8F4]">Search</button>
                </div>
              </label>
              <label className="text-sm"><span className="block text-[#687A73] mb-1">Source</span>
                <select value={source} onChange={(e) => { setSource(e.target.value); setPage(1); }} className="h-10 rounded-lg border border-[#D9DED7] px-3 outline-none focus:border-[#173F35]">
                  <option value="">All</option><option value="website">Website</option><option value="home">Home</option><option value="chemist">Chemist</option><option value="clinic">Clinic</option>
                </select>
              </label>
              <label className="text-sm"><span className="block text-[#687A73] mb-1">From</span><input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="h-10 rounded-lg border border-[#D9DED7] px-3 outline-none focus:border-[#173F35]" /></label>
              <label className="text-sm"><span className="block text-[#687A73] mb-1">To</span><input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="h-10 rounded-lg border border-[#D9DED7] px-3 outline-none focus:border-[#173F35]" /></label>
            </div>
          </div>

          <div className="mt-6 overflow-auto border border-[#E5E8E1] rounded-xl">
            <table className="min-w-full text-sm">
              <thead className="bg-[#F7F8F4] text-left text-[#687A73]">
                <tr>
                  <th className="px-3 py-2 font-medium"><button onClick={() => toggleSort("patient_code")} className="hover:text-[#173F35]">Patient ID{sortMark("patient_code")}</button></th>
                  <th className="px-3 py-2 font-medium"><button onClick={() => toggleSort("full_name")} className="hover:text-[#173F35]">Name{sortMark("full_name")}</button></th>
                  <th className="px-3 py-2 font-medium"><button onClick={() => toggleSort("mobile_number")} className="hover:text-[#173F35]">Mobile{sortMark("mobile_number")}</button></th>
                  <th className="px-3 py-2 font-medium">Age/Gender</th>
                  <th className="px-3 py-2 font-medium">Location</th>
                  <th className="px-3 py-2 font-medium">BP</th>
                  <th className="px-3 py-2 font-medium">HR</th>
                  <th className="px-3 py-2 font-medium"><button onClick={() => toggleSort("bmi")} className="hover:text-[#173F35]">BMI{sortMark("bmi")}</button></th>
                  <th className="px-3 py-2 font-medium"><button onClick={() => toggleSort("lifestyle_score")} className="hover:text-[#173F35]">Score{sortMark("lifestyle_score")}</button></th>
                  <th className="px-3 py-2 font-medium"><button onClick={() => toggleSort("created_at")} className="hover:text-[#173F35]">Date{sortMark("created_at")}</button></th>
                  <th className="px-3 py-2 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-[#EDF0EA]">
                    <td className="px-3 py-2 font-medium text-[#173F35]">{r.patient?.patient_code || "-"}</td>
                    <td className="px-3 py-2">{r.patient?.full_name || "-"}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{r.patient?.mobile_number || "-"}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{r.patient ? `${r.patient.age} / ${r.patient.gender}` : "-"}</td>
                    <td className="px-3 py-2">{r.patient?.location || "-"}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{fmtBp(r.systolic_bp, r.diastolic_bp)}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{r.heart_rate != null ? `${r.heart_rate} BPM` : "-"}</td>
                    <td className="px-3 py-2">{r.bmi ?? "-"}</td>
                    <td className="px-3 py-2">{r.lifestyle_score != null ? `${r.lifestyle_score}/21` : "-"}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{fmt(r.created_at)}</td>
                    <td className="px-3 py-2"><button type="button" onClick={() => selectRecord(r)} title={`View full report for ${r.patient?.full_name || r.patient?.patient_code || "this patient"}`} className="rounded-lg bg-[#173F35] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90">View</button></td>
                  </tr>
                ))}
                {!loading && rows.length === 0 && <tr><td colSpan={11} className="px-3 py-8 text-center text-[#687A73]">No records found.</td></tr>}
                {loading && <tr><td colSpan={11} className="px-3 py-8 text-center text-[#687A73]">Loading…</td></tr>}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 text-sm text-[#687A73]">
            <p>Page {pagination.page} of {pagination.totalPages} · {pagination.total} record(s)</p>
            <div className="flex gap-2">
              <button disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-lg border border-[#D9DED7] px-3 py-1.5 disabled:opacity-40">Previous</button>
              <button disabled={page >= pagination.totalPages || loading} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-[#D9DED7] px-3 py-1.5 disabled:opacity-40">Next</button>
            </div>
          </div>
        </div>

        {selected && (
          <div ref={reportRef} className="mt-8 scroll-mt-24 rounded-2xl border border-[#E5E8E1] bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#65736D]">Full health report</p>
                <h3 className="text-xl font-semibold mt-1">
                  {selected.patient?.full_name || "Unknown patient"}{" "}
                  <span className="text-[#687A73] font-normal">({selected.patient?.patient_code || "-"})</span>
                </h3>
                <p className="text-sm text-[#687A73] mt-1">
                  {selected.patient?.mobile_number || "-"} · Age {selected.patient?.age ?? "-"} / {selected.patient?.gender || "-"} · {fmt(selected.created_at)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSelectedPdf}
                  disabled={!selectedReport || downloadingPdf}
                  className="rounded-lg bg-[#173F35] px-3 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  {downloadingPdf ? "Preparing PDF…" : "Download PDF"}
                </button>
                <button
                  type="button"
                  onClick={handleSelectedPrint}
                  disabled={!selectedReport}
                  className="rounded-lg border border-[#D9DED7] px-3 py-2 text-sm disabled:opacity-50"
                >
                  Print Report
                </button>
                <button
                  type="button"
                  onClick={handleSelectedWhatsApp}
                  disabled={!selectedReport || sendingWhatsApp}
                  className="rounded-lg bg-[#1F8F5F] px-3 py-2 text-sm font-semibold text-white hover:bg-[#18734C] disabled:opacity-50"
                >
                  {sendingWhatsApp ? "Sending…" : "Send on WhatsApp"}
                </button>
                <button onClick={() => setSelected(null)} className="rounded-lg border border-[#D9DED7] px-3 py-2 text-sm">Close</button>
              </div>
            </div>

            {actionError && (
              <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {actionError}
              </div>
            )}
            {whatsappNotice && (
              <div role="status" className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                {whatsappNotice}
              </div>
            )}

            <div className="mt-5 grid gap-6 xl:grid-cols-[320px_1fr]">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <Info label="Location" value={selected.patient?.location || "-"} />
                <Info label="Source" value={selected.patient?.registration_source || "-"} />
                <Info label="BP" value={fmtBp(selected.systolic_bp, selected.diastolic_bp)} />
                <Info label="Heart rate" value={selected.heart_rate != null ? `${selected.heart_rate} BPM` : "-"} />
                <Info label="Weight / Height" value={`${selected.weight_kg ?? "-"} kg / ${selected.height_cm ?? "-"} cm`} />
                <Info label="BMI" value={selected.bmi ?? "-"} />
                <Info label="Blood sugar" value={selected.blood_sugar || "-"} />
                <Info label="Lifestyle score" value={selected.lifestyle_score != null ? `${selected.lifestyle_score}/21` : "-"} />
                <div className="col-span-2"><Info label="Conditions" value={selected.existing_health_conditions || "-"} /></div>
                <div className="col-span-2"><Info label="Symptoms" value={selected.current_symptoms || "-"} /></div>
                <div className="col-span-2"><Info label="Notes" value={selected.additional_notes || "-"} /></div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#65736D] mb-2">
                    Assessment answers (1–21, in order)
                  </p>
                  <p className="text-xs text-[#687A73]">Submitted: {fmt(selected.created_at)}</p>
                </div>
                <div className="max-h-[420px] overflow-auto border border-[#E5E8E1] rounded-xl">
                  <table className="min-w-full text-sm">
                    <thead className="sticky top-0 bg-[#F7F8F4] text-left text-[#687A73]">
                      <tr>
                        <th className="px-3 py-2 font-medium">#</th>
                        <th className="px-3 py-2 font-medium">Question</th>
                        <th className="px-3 py-2 font-medium">Answer</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {LIFESTYLE_QUESTIONS.map((question, index) => {
                        const hasAnswers = selected.lifestyle_answers?.length === 21;
                        const value = hasAnswers ? (selected.lifestyle_answers?.[index] ? 1 : 0) : null;
                        const status = value === null ? null : getAnswerStatus(index, value);
                        return (
                          <tr key={question.en} className="border-t border-[#EDF0EA] align-top">
                            <td className="px-3 py-2 font-medium text-[#687A73]">{index + 1}</td>
                            <td className="px-3 py-2">{question.en}</td>
                            <td className="px-3 py-2 whitespace-nowrap font-medium">{value === null ? "-" : value ? "Yes" : "No"}</td>
                            <td className="px-3 py-2 whitespace-nowrap">
                              {status ? (
                                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${status === "green" ? "bg-green-100 text-green-800" : status === "yellow" ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-800"}`}>
                                  {ANSWER_STATUS_LABEL[status]}
                                </span>
                              ) : (
                                <span className="text-[#687A73]">Not recorded</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

              </div>
            </div>

            <div className="mt-8 border-t border-[#E5E8E1] pt-6">
              <div className="mb-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#65736D]">Personalized health assessment report</p>
                <h3 className="mt-1 text-xl font-semibold text-[#173F35]">Complete report (sections A-C + follow-up)</h3>
              </div>
              {selectedReport ? (
                <LifestyleReportView report={selectedReport} />
              ) : (
                <div className="rounded-xl border border-dashed border-[#C8D0C8] bg-[#FAFBF9] p-5 text-sm text-[#687A73]">
                  This record does not have all 21 lifestyle answers saved in a readable format, so the full structured report cannot be displayed.
                </div>
              )}
            </div>

            <details className="mt-6 rounded-xl border border-[#D9DED7] bg-[#FCFCFA] p-4">
              <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.14em] text-[#65736D]">
                Stored report text (as saved)
              </summary>
              <textarea
                readOnly
                value={selected.report_text || ""}
                className="mt-3 min-h-[280px] w-full rounded-lg border border-[#D9DED7] bg-white p-3 font-mono text-xs leading-5 text-[#173F35]"
                aria-label="Stored health report text"
              />
            </details>
          </div>
        )}

        <p className="mt-6 text-xs text-[#687A73]">Access is restricted to signed-in admin users listed in server <code>ADMIN_EMAILS</code> (or <code>DOCTOR_EMAIL</code>). Data is loaded from the Next.js API using a Supabase Auth token; the service-role key is never exposed to the browser.</p>
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl border border-[#E5E8E1] bg-white p-5">
      <p className="text-sm text-[#687A73]">{label}</p>
      <p className="mt-2 text-3xl font-bold text-[#173F35]">{value}</p>
    </div>
  );
}
function Info({ label, value }: { label: string; value: string | number | null | undefined }) {
  return <div className="rounded-lg bg-[#F7F8F4] px-3 py-2"><p className="text-[11px] uppercase tracking-[0.08em] text-[#687A73]">{label}</p><p className="mt-1 text-[#173F35] break-words">{value ?? "-"}</p></div>;
}

