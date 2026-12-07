import { supabase, requireSupabase } from "../lib/supabase.js";
import { verifyMetaSignature } from "../lib/metaSignature.js";

/**
 * GET /webhook
 * Meta webhook verification.
 */
export function verifyWebhook(req, res) {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  const verifyToken = process.env.META_VERIFY_TOKEN;
  if (!verifyToken) {
    return res.status(500).send("META_VERIFY_TOKEN is not configured");
  }

  if (mode === "subscribe" && token === verifyToken) {
    console.log("Webhook verified successfully.");
    return res.status(200).send(String(challenge ?? ""));
  }

  console.warn("Webhook verification failed.", { mode, tokenPresent: Boolean(token) });
  return res.status(403).send("Forbidden");
}

function toIsoTimestamp(unixSeconds) {
  const n = Number(unixSeconds);
  if (!Number.isFinite(n)) return null;
  return new Date(n * 1000).toISOString();
}

function extractMessageText(message) {
  if (!message || typeof message !== "object") return null;
  switch (message.type) {
    case "text":
      return message.text?.body ?? null;
    case "button":
      return message.button?.text ?? null;
    case "interactive":
      return (
        message.interactive?.button_reply?.title ||
        message.interactive?.list_reply?.title ||
        null
      );
    case "image":
      return message.image?.caption ?? "[image]";
    case "document":
      return message.document?.caption ?? message.document?.filename ?? "[document]";
    case "audio":
      return "[audio]";
    case "video":
      return message.video?.caption ?? "[video]";
    case "sticker":
      return "[sticker]";
    case "location":
      return message.location?.name || message.location?.address || "[location]";
    case "contacts":
      return "[contacts]";
    case "reaction":
      return message.reaction?.emoji ?? "[reaction]";
    default:
      return null;
  }
}

function normalizePhone(phone) {
  // WhatsApp sends digits (wa_id/from) like "9198...". Keep digits and leading + if present.
  const s = String(phone ?? "").trim();
  const cleaned = s.replace(/[^\d+]/g, "");
  return cleaned || null;
}

async function findOrCreateCustomer(phone, messageTimestampIso) {
  const ts = messageTimestampIso || new Date().toISOString();

  // Try to find existing customer first (keeps first_message_at stable).
  const { data: existing, error: findErr } = await supabase
    .from("whatsapp_customers")
    .select("id, first_message_at, last_message_at")
    .eq("phone_number", phone)
    .maybeSingle();
  if (findErr) throw findErr;

  if (existing) {
    const updates = {};
    if (!existing.first_message_at || new Date(ts) < new Date(existing.first_message_at)) {
      updates.first_message_at = ts;
    }
    if (!existing.last_message_at || new Date(ts) > new Date(existing.last_message_at)) {
      updates.last_message_at = ts;
    }
    if (Object.keys(updates).length > 0) {
      const { error: updateErr } = await supabase
        .from("whatsapp_customers")
        .update(updates)
        .eq("id", existing.id);
      if (updateErr) throw updateErr;
    }
    return { customer: { ...existing, ...updates }, created: false };
  }

  // Create new customer. Handle race (unique phone_number) by re-reading.
  const { data: created, error: insertErr } = await supabase
    .from("whatsapp_customers")
    .insert({
      phone_number: phone,
      first_message_at: ts,
      last_message_at: ts,
    })
    .select("id, first_message_at, last_message_at")
    .single();

  if (!insertErr && created) return { customer: created, created: true };

  // If another request inserted the same phone number concurrently, fetch it.
  if (insertErr?.code === "23505") {
    const { data: raced, error: racedErr } = await supabase
      .from("whatsapp_customers")
      .select("id, first_message_at, last_message_at")
      .eq("phone_number", phone)
      .maybeSingle();
    if (racedErr || !raced) throw insertErr || racedErr;
    return { customer: raced, created: false };
  }

  throw insertErr;
}

/**
 * POST /webhook
 * Receives WhatsApp Cloud API webhook events.
 * - Verifies signature.
 * - Extracts incoming messages.
 * - Upserts customer + inserts message (dedup by whatsapp_message_id).
 * - Always returns 200 after receipt (so Meta doesn't retry endlessly).
 */
export async function receiveWebhook(req, res) {
  // Signature verification: reject if invalid.
  const sig = verifyMetaSignature(req);
  if (!sig.ok) {
    console.warn("Webhook signature verification failed:", sig.reason);
    return res.status(401).json({ success: false, error: "Invalid signature" });
  }

  const body = req.body;
  if (!body || body.object !== "whatsapp_business_account") {
    // Not a WhatsApp event we handle; acknowledge.
    return res.status(200).json({ success: true, ignored: true });
  }

  if (!requireSupabase(res)) return;

  const results = { customersCreated: 0, messagesInserted: 0, duplicates: 0, skipped: 0 };

  try {
    const entries = Array.isArray(body.entry) ? body.entry : [];

    for (const entry of entries) {
      const changes = Array.isArray(entry?.changes) ? entry.changes : [];
      for (const change of changes) {
        const value = change?.value;
        const messages = Array.isArray(value?.messages) ? value.messages : [];
        if (messages.length === 0) continue; // status updates etc.

        // Optional contact name map (useful for logs; not stored in schema)
        const contacts = Array.isArray(value?.contacts) ? value.contacts : [];
        const contactNameByWaId = new Map();
        for (const c of contacts) {
          if (c?.wa_id) contactNameByWaId.set(String(c.wa_id), c?.profile?.name ?? null);
        }

        for (const message of messages) {
          const phone = normalizePhone(message.from);
          const whatsappMessageId = message.id ? String(message.id) : null;
          const messageType = String(message.type || "unknown");
          const messageText = extractMessageText(message);
          const messageTimestamp = toIsoTimestamp(message.timestamp);

          if (!phone || !whatsappMessageId) {
            results.skipped += 1;
            console.warn("Skipping message missing phone/id", { hasPhone: !!phone, hasId: !!whatsappMessageId });
            continue;
          }

          // 1) Find/create customer (dedupe by unique phone_number).
          let customerRow;
          try {
            const r = await findOrCreateCustomer(phone, messageTimestamp);
            customerRow = r.customer;
            if (r.created) results.customersCreated += 1;
          } catch (err) {
            console.error("Customer upsert failed:", err);
            results.skipped += 1;
            continue;
          }

          // 2) Insert message (dedupe by whatsapp_message_id unique).
          const { error: msgError } = await supabase.from("whatsapp_messages").insert({
            customer_id: customerRow.id,
            whatsapp_message_id: whatsappMessageId,
            message_text: messageText,
            message_type: messageType,
            message_timestamp: messageTimestamp,
          });

          if (msgError) {
            // Postgres unique violation (duplicate webhook delivery).
            if (msgError.code === "23505") {
              results.duplicates += 1;
              console.log("Duplicate webhook message ignored:", whatsappMessageId);
            } else {
              console.error("Message insert failed:", msgError);
              results.skipped += 1;
            }
            continue;
          }

          results.messagesInserted += 1;
          console.log("Stored WhatsApp message", {
            from: phone,
            name: contactNameByWaId.get(String(message.from)) ?? undefined,
            whatsappMessageId,
            messageType,
          });
        }
      }
    }
  } catch (err) {
    // Log but still return 200 to avoid Meta retry storms for bad payloads.
    console.error("Error processing webhook:", err);
  }

  return res.status(200).json({ success: true, ...results });
}

