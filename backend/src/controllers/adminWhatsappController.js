import { supabase, requireSupabase } from "../lib/supabase.js";

function parseDateOrNull(value) {
  if (!value || typeof value !== "string") return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

// GET /api/admin/whatsapp/stats
export async function getDashboardStats(_req, res, next) {
  try {
    if (!requireSupabase(res)) return;

    const [clicks, customers, messages] = await Promise.all([
      supabase.from("whatsapp_clicks").select("id", { count: "exact", head: true }),
      supabase.from("whatsapp_customers").select("id", { count: "exact", head: true }),
      supabase.from("whatsapp_messages").select("id", { count: "exact", head: true }),
    ]);

    if (clicks.error) throw clicks.error;
    if (customers.error) throw customers.error;
    if (messages.error) throw messages.error;

    res.json({
      success: true,
      stats: {
        totalClicks: clicks.count ?? 0,
        totalCustomers: customers.count ?? 0,
        totalMessages: messages.count ?? 0,
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/whatsapp/customers?search=&from=&to=&page=&limit=
export async function listCustomers(req, res, next) {
  try {
    if (!requireSupabase(res)) return;

    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const from = parseDateOrNull(req.query.from);
    const to = parseDateOrNull(req.query.to);
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || "20"), 10) || 20));
    const offset = (page - 1) * limit;

    let query = supabase
      .from("whatsapp_customers")
      .select("id, phone_number, first_message_at, last_message_at, created_at", { count: "exact" })
      .order("last_message_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (search) {
      // safe parameterized filter via Supabase query builder
      query = query.ilike("phone_number", `%${search}%`);
    }
    if (from) query = query.gte("last_message_at", from);
    if (to) query = query.lte("last_message_at", to);

    const { data, error, count } = await query;
    if (error) throw error;

    res.json({
      success: true,
      customers: data ?? [],
      pagination: { page, limit, total: count ?? 0, totalPages: Math.ceil((count ?? 0) / limit) },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/whatsapp/messages?search=&from=&to=&page=&limit=
export async function listMessages(req, res, next) {
  try {
    if (!requireSupabase(res)) return;

    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const from = parseDateOrNull(req.query.from);
    const to = parseDateOrNull(req.query.to);
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || "20"), 10) || 20));
    const offset = (page - 1) * limit;

    // Join customer phone number for display.
    let query = supabase
      .from("whatsapp_messages")
      .select(
        "id, customer_id, whatsapp_message_id, message_text, message_type, message_timestamp, created_at, whatsapp_customers(phone_number)",
        { count: "exact" }
      )
      .order("message_timestamp", { ascending: false, nullsFirst: false })
      .range(offset, offset + limit - 1);

    if (from) query = query.gte("message_timestamp", from);
    if (to) query = query.lte("message_timestamp", to);

    // Search by phone number: resolve matching customer ids first (keeps query parameterized).
    if (search) {
      const { data: matches, error: matchErr } = await supabase
        .from("whatsapp_customers")
        .select("id")
        .ilike("phone_number", `%${search}%`)
        .limit(200);
      if (matchErr) throw matchErr;
      const ids = (matches ?? []).map((m) => m.id);
      if (ids.length === 0) {
        return res.json({ success: true, messages: [], pagination: { page, limit, total: 0, totalPages: 0 } });
      }
      query = query.in("customer_id", ids);
    }

    const { data, error, count } = await query;
    if (error) throw error;

    const messages = (data ?? []).map((row) => ({
      id: row.id,
      customer_id: row.customer_id,
      phone_number: row.whatsapp_customers?.phone_number ?? null,
      whatsapp_message_id: row.whatsapp_message_id,
      message_text: row.message_text,
      message_type: row.message_type,
      message_timestamp: row.message_timestamp,
      created_at: row.created_at,
    }));

    res.json({
      success: true,
      messages,
      pagination: { page, limit, total: count ?? 0, totalPages: Math.ceil((count ?? 0) / limit) },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/whatsapp/customers/:id/conversation
export async function getCustomerConversation(req, res, next) {
  try {
    if (!requireSupabase(res)) return;

    const { id } = req.params;
    if (!id) return res.status(400).json({ success: false, error: "Customer id is required." });

    const { data: customer, error: custErr } = await supabase
      .from("whatsapp_customers")
      .select("id, phone_number, first_message_at, last_message_at, created_at")
      .eq("id", id)
      .maybeSingle();
    if (custErr) throw custErr;
    if (!customer) return res.status(404).json({ success: false, error: "Customer not found." });

    const { data: messages, error: msgErr } = await supabase
      .from("whatsapp_messages")
      .select("id, whatsapp_message_id, message_text, message_type, message_timestamp, created_at")
      .eq("customer_id", id)
      .order("message_timestamp", { ascending: true, nullsFirst: false });
    if (msgErr) throw msgErr;

    res.json({ success: true, customer, messages: messages ?? [] });
  } catch (err) {
    next(err);
  }
}
