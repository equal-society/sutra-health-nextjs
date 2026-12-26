/**
 * Server-side Meta WhatsApp Cloud API delivery helpers for Express.
 * Mirrors lib/whatsapp-delivery.ts so both servers share the same behavior.
 */

export const WHATSAPP_TEXT_LIMIT = 4096;
const SAFE_CHUNK_LIMIT = 3800;

export function getWhatsAppConfig() {
  const accessToken = (process.env.META_ACCESS_TOKEN || "").trim();
  const phoneNumberId = (process.env.META_PHONE_NUMBER_ID || "").trim();
  if (!accessToken || !phoneNumberId) return null;
  const graphApiVersion = (process.env.META_GRAPH_API_VERSION || "v20.0").trim() || "v20.0";
  return { accessToken, phoneNumberId, graphApiVersion };
}

export function normalizeWhatsAppRecipient(value) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const digits = String(value).replace(/\D/g, "");
  if (!digits) return null;

  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  if (digits.length === 13 && digits.startsWith("091")) return digits.slice(1);
  if (digits.length >= 10 && digits.length <= 15) return digits;
  return null;
}

export function splitWhatsAppMessage(text, maxLength = SAFE_CHUNK_LIMIT) {
  const limit = Math.max(100, Math.min(WHATSAPP_TEXT_LIMIT - 100, maxLength));
  const normalized = String(text ?? "").replace(/\r\n/g, "\n");
  if (normalized.length <= limit) return [normalized];

  const lines = normalized.split("\n");
  const chunks = [];
  let current = "";

  const flush = () => {
    if (current.length > 0) {
      chunks.push(current);
      current = "";
    }
  };

  const pushLongText = (value) => {
    let remaining = value;
    while (remaining.length > limit) {
      let cut = remaining.lastIndexOf(" ", limit);
      if (cut < Math.floor(limit * 0.6)) cut = limit;
      chunks.push(remaining.slice(0, cut));
      remaining = remaining.slice(cut).replace(/^ +/, "");
    }
    if (remaining.length > 0) current = remaining;
  };

  for (const line of lines) {
    const separator = current.length > 0 ? "\n" : "";
    if (current.length + separator.length + line.length <= limit) {
      current += separator + line;
      continue;
    }
    flush();
    if (line.length > limit) {
      pushLongText(line);
    } else {
      current = line;
    }
  }
  flush();

  return chunks.length > 0 ? chunks : [normalized];
}

async function sendSingleTextMessage(config, to, body) {
  const url = `https://graph.facebook.com/${encodeURIComponent(config.graphApiVersion)}/${encodeURIComponent(config.phoneNumberId)}/messages`;
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to,
        type: "text",
        text: { preview_url: false, body },
      }),
    });
  } catch (error) {
    console.error("WhatsApp send network error:", error);
    return { ok: false, error: "Could not reach the WhatsApp service. Please try again.", httpStatus: 502 };
  }

  const json = await response.json().catch(() => null);
  if (!response.ok) {
    console.error("WhatsApp API error:", response.status, json?.error ?? json);
    return {
      ok: false,
      error: json?.error?.message || `WhatsApp service returned ${response.status}.`,
      httpStatus: 502,
    };
  }
  return { ok: true, messageId: json?.messages?.[0]?.id || "" };
}

export async function sendWhatsAppReportText(to, text) {
  const config = getWhatsAppConfig();
  if (!config) {
    return {
      ok: false,
      code: "WHATSAPP_NOT_CONFIGURED",
      error:
        "WhatsApp delivery is not configured on the server. Set META_ACCESS_TOKEN and META_PHONE_NUMBER_ID to enable sending.",
      sentParts: 0,
      httpStatus: 503,
    };
  }

  const recipient = normalizeWhatsAppRecipient(to);
  if (!recipient) {
    return {
      ok: false,
      code: "WHATSAPP_API_ERROR",
      error: "The patient's mobile number is not valid for WhatsApp delivery.",
      sentParts: 0,
      httpStatus: 422,
    };
  }

  const chunks = splitWhatsAppMessage(text);
  const messageIds = [];
  for (const chunk of chunks) {
    const result = await sendSingleTextMessage(config, recipient, chunk);
    if (!result.ok) {
      return {
        ok: false,
        code: "WHATSAPP_API_ERROR",
        error: result.error,
        sentParts: messageIds.length,
        httpStatus: result.httpStatus,
      };
    }
    messageIds.push(result.messageId);
  }
  return { ok: true, messageIds };
}
