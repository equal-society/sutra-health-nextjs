"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { adminFetch, getSupabaseBrowser } from "@/lib/whatsapp-admin";
import { getErrorMessage } from "@/lib/errors";

type Stats = { totalClicks: number; totalCustomers: number; totalMessages: number };
type Customer = {
  id: string;
  phone_number: string;
  first_message_at: string;
  last_message_at: string;
  created_at: string;
};
type MessageRow = {
  id: string;
  customer_id: string;
  phone_number: string | null;
  whatsapp_message_id: string;
  message_text: string | null;
  message_type: string;
  message_timestamp: string | null;
  created_at: string;
};
type Conversation = {
  customer: Customer;
  messages: Array<{
    id: string;
    whatsapp_message_id: string;
    message_text: string | null;
    message_type: string;
    message_timestamp: string | null;
    created_at: string;
  }>;
};

function fmt(v?: string | null) {
  if (!v) return "-";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toLocaleString("en-IN");
}

export default function AdminWhatsAppDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selected, setSelected] = useState<Conversation | null>(null);
  const [loadingConversation, setLoadingConversation] = useState(false);

  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (search.trim()) p.set("search", search.trim());
    if (from) p.set("from", new Date(from).toISOString());
    if (to) p.set("to", new Date(`${to}T23:59:59`).toISOString());
    p.set("limit", "50");
    return p.toString();
  }, [search, from, to]);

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

      const [statsRes, customersRes, messagesRes] = await Promise.all([
        adminFetch("/api/admin/whatsapp/stats"),
        adminFetch(`/api/admin/whatsapp/customers?${query}`),
        adminFetch(`/api/admin/whatsapp/messages?${query}`),
      ]);

      setStats(statsRes.stats);
      setCustomers(customersRes.customers || []);
      setMessages(messagesRes.messages || []);
    } catch (err: unknown) {
      const msg = getErrorMessage(err, "Failed to load dashboard.");
      setError(msg);
      if (msg.toLowerCase().includes("not signed in")) {
        router.replace("/admin/whatsapp/login");
      }
    } finally {
      setLoading(false);
    }
  }, [query, router]);

  useEffect(() => {
    // Reload whenever the filters change.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function openConversation(customerId: string) {
    setLoadingConversation(true);
    setError("");
    try {
      const res = await adminFetch(`/api/admin/whatsapp/customers/${customerId}/conversation`);
      setSelected({ customer: res.customer, messages: res.messages || [] });
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Failed to load conversation."));
    } finally {
      setLoadingConversation(false);
    }
  }

  async function signOut() {
    const supabase = getSupabaseBrowser();
    await supabase.auth.signOut();
    router.replace("/admin/whatsapp/login");
  }

  return (
    <main className="min-h-screen bg-[#FAF8F1] text-[#173F35]">
      <header className="border-b border-[#E5E8E1] bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#65736D]">Admin</p>
            <h1 className="text-2xl font-bold">WhatsApp Customers</h1>
            <p className="text-sm text-[#687A73] mt-1">Numbers and messages captured from WhatsApp webhooks.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="/admin/health-screenings" className="rounded-xl border border-[#D9DED7] px-4 py-2 text-sm font-medium hover:bg-[#F1F4ED]">Health Screening Records</a>
            <button onClick={load} className="rounded-xl border border-[#D9DED7] px-4 py-2 text-sm font-medium hover:bg-[#F1F4ED]">Refresh</button>
            <button onClick={signOut} className="rounded-xl bg-[#173F35] px-4 py-2 text-sm font-semibold text-white hover:opacity-90">Sign out</button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {error && <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard label="WhatsApp button clicks" value={stats?.totalClicks ?? (loading ? "…" : 0)} />
          <StatCard label="Unique customers" value={stats?.totalCustomers ?? (loading ? "…" : 0)} />
          <StatCard label="Messages received" value={stats?.totalMessages ?? (loading ? "…" : 0)} />
        </div>

        <div className="mt-8 rounded-2xl border border-[#E5E8E1] bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="text-lg font-semibold">Customers & messages</h2>
              <p className="text-sm text-[#687A73]">Filter by phone number or date range (last message date).</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <label className="text-sm">
                <span className="block text-[#687A73] mb-1">Search phone</span>
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="e.g. 9198..." className="h-10 w-full sm:w-56 rounded-lg border border-[#D9DED7] px-3 outline-none focus:border-[#173F35]" />
              </label>
              <label className="text-sm">
                <span className="block text-[#687A73] mb-1">From</span>
                <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-10 rounded-lg border border-[#D9DED7] px-3 outline-none focus:border-[#173F35]" />
              </label>
              <label className="text-sm">
                <span className="block text-[#687A73] mb-1">To</span>
                <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-10 rounded-lg border border-[#D9DED7] px-3 outline-none focus:border-[#173F35]" />
              </label>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-semibold text-[#36594E] mb-3">Customers</h3>
              <div className="overflow-auto border border-[#E5E8E1] rounded-xl">
                <table className="min-w-full text-sm">
                  <thead className="bg-[#F7F8F4] text-left text-[#687A73]">
                    <tr>
                      <th className="px-3 py-2 font-medium">Phone</th>
                      <th className="px-3 py-2 font-medium">First contact</th>
                      <th className="px-3 py-2 font-medium">Last contact</th>
                      <th className="px-3 py-2 font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.length === 0 ? (
                      <tr><td className="px-3 py-6 text-[#687A73]" colSpan={4}>{loading ? "Loading..." : "No customers yet."}</td></tr>
                    ) : customers.map((c) => (
                      <tr key={c.id} className="border-t border-[#EEF0EA]">
                        <td className="px-3 py-2 font-medium">{c.phone_number}</td>
                        <td className="px-3 py-2 text-[#687A73] whitespace-nowrap">{fmt(c.first_message_at)}</td>
                        <td className="px-3 py-2 text-[#687A73] whitespace-nowrap">{fmt(c.last_message_at)}</td>
                        <td className="px-3 py-2">
                          <button onClick={() => openConversation(c.id)} className="text-[#173F35] font-semibold underline underline-offset-2">View</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#36594E] mb-3">Recent messages</h3>
              <div className="overflow-auto border border-[#E5E8E1] rounded-xl">
                <table className="min-w-full text-sm">
                  <thead className="bg-[#F7F8F4] text-left text-[#687A73]">
                    <tr>
                      <th className="px-3 py-2 font-medium">Phone</th>
                      <th className="px-3 py-2 font-medium">Message</th>
                      <th className="px-3 py-2 font-medium">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {messages.length === 0 ? (
                      <tr><td className="px-3 py-6 text-[#687A73]" colSpan={3}>{loading ? "Loading..." : "No messages yet."}</td></tr>
                    ) : messages.map((m) => (
                      <tr key={m.id} className="border-t border-[#EEF0EA] align-top">
                        <td className="px-3 py-2 font-medium whitespace-nowrap">{m.phone_number || "-"}</td>
                        <td className="px-3 py-2 text-[#36594E]">
                          <span className="text-[11px] uppercase tracking-wide text-[#687A73] mr-2">{m.message_type}</span>
                          <span>{m.message_text || <em className="text-[#687A73]">(no text)</em>}</span>
                        </td>
                        <td className="px-3 py-2 text-[#687A73] whitespace-nowrap">{fmt(m.message_timestamp || m.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-[#E5E8E1] bg-white p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">Conversation</h2>
              <p className="text-sm text-[#687A73]">
                {selected ? `Customer: ${selected.customer.phone_number}` : "Select a customer to view their conversation."}
              </p>
            </div>
            {selected && (
              <button onClick={() => setSelected(null)} className="text-sm font-medium text-[#687A73] underline">Close</button>
            )}
          </div>

          <div className="mt-4 border border-[#E5E8E1] rounded-xl bg-[#FBFCF9] p-4 min-h-[120px]">
            {loadingConversation ? (
              <p className="text-sm text-[#687A73]">Loading conversation...</p>
            ) : !selected ? (
              <p className="text-sm text-[#687A73]">No conversation selected.</p>
            ) : selected.messages.length === 0 ? (
              <p className="text-sm text-[#687A73]">No messages for this customer.</p>
            ) : (
              <div className="space-y-3">
                {selected.messages.map((m) => (
                  <div key={m.id} className="max-w-2xl rounded-xl bg-white border border-[#E5E8E1] px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[11px] uppercase tracking-wide text-[#687A73]">{m.message_type}</span>
                      <span className="text-xs text-[#687A73]">{fmt(m.message_timestamp || m.created_at)}</span>
                    </div>
                    <p className="mt-1 text-sm text-[#202522] whitespace-pre-wrap">{m.message_text || "(no text)"}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <p className="mt-6 text-xs text-[#687A73]">
          Privacy note: this dashboard stores WhatsApp click metadata (page/time) and any customer/message records present in the database.
        </p>
      </div>
    </main>
  );
}

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl border border-[#E5E8E1] bg-white p-6">
      <p className="text-sm text-[#687A73]">{label}</p>
      <p className="mt-2 text-3xl font-bold text-[#173F35]">{value}</p>
    </div>
  );
}

