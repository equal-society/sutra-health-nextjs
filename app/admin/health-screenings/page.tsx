"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { adminFetch, getSupabaseBrowser } from "@/lib/whatsapp-admin";
import { getErrorMessage } from "@/lib/errors";

type Patient = { patient_code: string; full_name: string; mobile_number: string; age: number; gender: string; location?: string | null; registration_source: string; };
type RecordRow = { id: string; created_at: string; systolic_bp: number | null; diastolic_bp: number | null; heart_rate: number | null; weight_kg: number | null; height_cm: number | null; bmi: number | null; blood_sugar: string | null; existing_health_conditions: string | null; current_symptoms: string | null; additional_notes: string | null; lifestyle_score: number | null; report_text: string; patient: Patient; };

function fmt(v?: string | null) { if (!v) return "-"; const d = new Date(v); return Number.isNaN(d.getTime()) ? v : d.toLocaleString("en-IN"); }

export default function AdminHealthScreeningsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<RecordRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [source, setSource] = useState("");
  const [selected, setSelected] = useState<RecordRow | null>(null);

  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (search.trim()) p.set("search", search.trim());
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    if (source) p.set("source", source);
    p.set("limit", "100");
    return p.toString();
  }, [search, from, to, source]);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const supabase = getSupabaseBrowser();
      const { data } = await supabase.auth.getSession();
      if (!data.session) { router.replace("/admin/whatsapp/login"); return; }
      const res = await adminFetch(`/api/health-screenings?${query}`);
      setRows(res.records || []);
    } catch (err: unknown) {
      const msg = getErrorMessage(err, "Failed to load records.");
      setError(msg);
      if (msg.toLowerCase().includes("not signed in")) router.replace("/admin/whatsapp/login");
    } finally { setLoading(false); }
  }, [query, router]);

  useEffect(() => {
    // Reload whenever the filters change.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function exportCsv() {
    try {
      const backend = (process.env.NEXT_PUBLIC_BACKEND_URL || "").replace(/\/$/, "");
      const supabase = getSupabaseBrowser();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token || !backend) throw new Error("Not signed in.");
      const res = await fetch(`${backend}/api/health-screenings?${query}&format=csv`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error("Export failed.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "health-screenings.csv"; a.click();
      URL.revokeObjectURL(url);
    } catch (err: unknown) { setError(getErrorMessage(err, "Export failed.")); }
  }

  const todayCount = rows.filter((r) => new Date(r.created_at).toDateString() === new Date().toDateString()).length;

  return (
    <main className="min-h-screen bg-[#FAF8F1] text-[#173F35]">
      <header className="border-b border-[#E5E8E1] bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#65736D]">Admin</p>
            <h1 className="text-2xl font-bold">Health Screening Records</h1>
            <p className="text-sm text-[#687A73] mt-1">Patient registrations and health reports saved from the assessment form.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={load} className="rounded-xl border border-[#D9DED7] px-4 py-2 text-sm font-medium hover:bg-[#F1F4ED]">Refresh</button>
            <button onClick={exportCsv} className="rounded-xl bg-[#173F35] px-4 py-2 text-sm font-semibold text-white hover:opacity-90">Export CSV</button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {error && <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Stat label="Total registrations" value={loading ? "…" : rows.length} />
          <Stat label="Today's registrations" value={loading ? "…" : todayCount} />
          <Stat label="Showing (filtered)" value={loading ? "…" : rows.length} />
        </div>

        <div className="mt-8 rounded-2xl border border-[#E5E8E1] bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="text-lg font-semibold">Patients</h2>
              <p className="text-sm text-[#687A73]">Search by name, mobile number, or Patient ID.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <label className="text-sm"><span className="block text-[#687A73] mb-1">Search</span><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name / mobile / HLT-..." className="h-10 w-full sm:w-56 rounded-lg border border-[#D9DED7] px-3 outline-none focus:border-[#173F35]" /></label>
              <label className="text-sm"><span className="block text-[#687A73] mb-1">Source</span>
                <select value={source} onChange={(e) => setSource(e.target.value)} className="h-10 rounded-lg border border-[#D9DED7] px-3 outline-none focus:border-[#173F35]">
                  <option value="">All</option><option value="website">Website</option><option value="home">Home</option><option value="chemist">Chemist</option><option value="clinic">Clinic</option>
                </select>
              </label>
              <label className="text-sm"><span className="block text-[#687A73] mb-1">From</span><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-10 rounded-lg border border-[#D9DED7] px-3 outline-none focus:border-[#173F35]" /></label>
              <label className="text-sm"><span className="block text-[#687A73] mb-1">To</span><input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-10 rounded-lg border border-[#D9DED7] px-3 outline-none focus:border-[#173F35]" /></label>
            </div>
          </div>

          <div className="mt-6 overflow-auto border border-[#E5E8E1] rounded-xl">
            <table className="min-w-full text-sm">
              <thead className="bg-[#F7F8F4] text-left text-[#687A73]">
                <tr>
                  <th className="px-3 py-2 font-medium">Patient ID</th>
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Mobile</th>
                  <th className="px-3 py-2 font-medium">Age/Gender</th>
                  <th className="px-3 py-2 font-medium">BMI</th>
                  <th className="px-3 py-2 font-medium">Score</th>
                  <th className="px-3 py-2 font-medium">Source</th>
                  <th className="px-3 py-2 font-medium">Date</th>
                  <th className="px-3 py-2 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-[#EDF0EA]">
                    <td className="px-3 py-2 font-medium text-[#173F35]">{r.patient?.patient_code}</td>
                    <td className="px-3 py-2">{r.patient?.full_name}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{r.patient?.mobile_number}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{r.patient?.age} / {r.patient?.gender}</td>
                    <td className="px-3 py-2">{r.bmi ?? "-"}</td>
                    <td className="px-3 py-2">{r.lifestyle_score ?? "-"}{r.lifestyle_score != null ? "/21" : ""}</td>
                    <td className="px-3 py-2 capitalize">{r.patient?.registration_source}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{fmt(r.created_at)}</td>
                    <td className="px-3 py-2"><button onClick={() => setSelected(r)} className="text-[#173F35] font-medium underline underline-offset-2">View</button></td>
                  </tr>
                ))}
                {!loading && rows.length === 0 && <tr><td colSpan={9} className="px-3 py-8 text-center text-[#687A73]">No records found.</td></tr>}
                {loading && <tr><td colSpan={9} className="px-3 py-8 text-center text-[#687A73]">Loading…</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        {selected && (
          <div className="mt-8 rounded-2xl border border-[#E5E8E1] bg-white p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#65736D]">Health report</p>
                <h3 className="text-xl font-semibold mt-1">{selected.patient?.full_name} <span className="text-[#687A73] font-normal">({selected.patient?.patient_code})</span></h3>
                <p className="text-sm text-[#687A73] mt-1">{selected.patient?.mobile_number} · {fmt(selected.created_at)}</p>
              </div>
              <button onClick={() => setSelected(null)} className="rounded-lg border border-[#D9DED7] px-3 py-2 text-sm">Close</button>
            </div>
            <div className="mt-5 grid gap-6 lg:grid-cols-2">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <Info label="BP" value={selected.systolic_bp != null ? `${selected.systolic_bp}/${selected.diastolic_bp ?? "-"} mmHg` : "-"} />
                <Info label="Heart rate" value={selected.heart_rate != null ? `${selected.heart_rate} BPM` : "-"} />
                <Info label="Weight / Height" value={`${selected.weight_kg ?? "-"} kg / ${selected.height_cm ?? "-"} cm`} />
                <Info label="BMI" value={selected.bmi ?? "-"} />
                <Info label="Blood sugar" value={selected.blood_sugar || "-"} />
                <Info label="Lifestyle score" value={selected.lifestyle_score != null ? `${selected.lifestyle_score}/21` : "-"} />
                <Info label="Source" value={selected.patient?.registration_source || "-"} />
                <div className="col-span-2"><Info label="Conditions" value={selected.existing_health_conditions || "-"} /></div>
                <div className="col-span-2"><Info label="Symptoms" value={selected.current_symptoms || "-"} /></div>
                <div className="col-span-2"><Info label="Notes" value={selected.additional_notes || "-"} /></div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#65736D] mb-2">Report text (WhatsApp format)</p>
                <textarea readOnly value={selected.report_text || ""} className="min-h-[320px] w-full rounded-xl border border-[#D9DED7] bg-[#FCFCFA] p-3 font-mono text-xs leading-5 text-[#173F35]" />
              </div>
            </div>
          </div>
        )}

        <p className="mt-6 text-xs text-[#687A73]">Access is restricted to signed-in admin users listed in backend <code>ADMIN_EMAILS</code>. Admin endpoints require a Supabase Auth token.</p>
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
