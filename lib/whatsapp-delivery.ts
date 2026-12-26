/**
 * Server-side helpers for delivering a personalised assessment report through
 * the Meta WhatsApp Cloud API.
 *
 * Used by the Next.js route `POST /api/health-screenings/whatsapp`. All
 * credentials are read from server-side environment variables:
 * - META_ACCESS_TOKEN
 * - META_PHONE_NUMBER_ID
 * - META_GRAPH_API_VERSION (optional, defaults to v20.0)
 */

export const WHATSAPP_TEXT_LIMIT = 4096;
const SAFE_CHUNK_LIMIT = 3800;

export type WhatsAppConfig = {
  accessToken: string;
  phoneNumberId: string;
  graphApiVersion: string;
};

export function getWhatsAppConfig(): WhatsAppConfig | null {
  const accessToken = (process.env.META_ACCESS_TOKEN || "").trim();
  const phoneNumberId = (process.env.META_PHONE_NUMBER_ID || "").trim();
  if (!accessToken || !phoneNumberId) return null;
  const graphApiVersion = (process.env.META_GRAPH_API_VERSION || "v20.0").trim() || "v20.0";
  return { accessToken, phoneNumberId, graphApiVersion };
}

/**
 * Normalize a stored Indian mobile number to the international format Meta
 * expects (country code + number without `+` or spaces).
 * Returns null when the number is too short/long to be a valid destination.
 */
export function normalizeWhatsAppRecipient(value: unknown): string | null {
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

/**
 * Split a long plain-text report into WhatsApp-sized text messages without
 * cutting words or lines when possible. Each chunk is at most `maxLength`
 * characters and all chunks re-join to the original report with newlines.
 */
export function splitWhatsAppMessage(text: string, maxLength = SAFE_CHUNK_LIMIT): string[] {
  const limit = Math.max(100, Math.min(WHATSAPP_TEXT_LIMIT - 100, maxLength));
  const normalized = text.replace(/\r\n/g, "\n");
  if (normalized.length <= limit) return [normalized];

  const lines = normalized.split("\n");
  const chunks: string[] = [];
  let current = "";

  const flush = () => {
    if (current.length > 0) {
      chunks.push(current);
      current = "";
    }
  };

  const pushLongText = (value: string) => {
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

export type WhatsAppSendResult =
  | { ok: true; messageIds: string[] }
  | {
      ok: false;
      code: "WHATSAPP_NOT_CONFIGURED" | "WHATSAPP_API_ERROR";
      error: string;
      sentParts: number;
      httpStatus: number;
    };

async function sendSingleTextMessage(
  config: WhatsAppConfig,
  to: string,
  body: string,
): Promise<{ ok: true; messageId: string } | { ok: false; error: string; httpStatus: number }> {
  const url = `https://graph.facebook.com/${encodeURIComponent(config.graphApiVersion)}/${encodeURIComponent(config.phoneNumberId)}/messages`;
  let response: Response;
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
    return {
      ok: false,
      error: "Could not reach the WhatsApp service. Please try again.",
      httpStatus: 502,
    };
  }

  const json = (await response.json().catch(() => null)) as
    | {
        messages?: Array<{ id?: string }>;
        error?: { message?: string; code?: number };
      }
    | null;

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

export async function sendWhatsAppReportText(
  to: string,
  text: string,
): Promise<WhatsAppSendResult> {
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
  const messageIds: string[] = [];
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
