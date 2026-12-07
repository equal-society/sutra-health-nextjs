import crypto from "crypto";

/**
 * Verify Meta X-Hub-Signature-256 header for webhook POSTs.
 * Meta signs the raw request body using the app secret.
 */
export function verifyMetaSignature(req) {
  const secret = process.env.META_APP_SECRET;
  if (!secret) {
    // If no secret is configured, refuse verification in production-like setups.
    return { ok: false, reason: "META_APP_SECRET is not configured" };
  }

  const header = req.get("x-hub-signature-256") || "";
  const match = header.match(/^sha256=([a-f0-9]{64})$/i);
  if (!match) return { ok: false, reason: "Missing or malformed X-Hub-Signature-256 header" };

  const expected = crypto.createHmac("sha256", secret).update(req.rawBody || Buffer.alloc(0)).digest("hex");
  const received = match[1].toLowerCase();

  // timingSafeEqual requires same length buffers.
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(received, "hex");
  if (a.length !== b.length) return { ok: false, reason: "Signature length mismatch" };

  const ok = crypto.timingSafeEqual(a, b);
  return ok ? { ok: true } : { ok: false, reason: "Signature mismatch" };
}
