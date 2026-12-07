import { supabase, requireSupabase } from "../lib/supabase.js";

/**
 * POST /api/whatsapp/click
 * Records a WhatsApp button click (page URL + timestamp). No phone number.
 */
export async function trackWhatsAppClick(req, res) {
  try {
    if (!requireSupabase(res)) return;

    const { pageUrl, referrer } = req.body ?? {};
    const safePageUrl = typeof pageUrl === "string" ? pageUrl.slice(0, 2000) : null;
    const safeReferrer = typeof referrer === "string" ? referrer.slice(0, 2000) : null;
    const userAgent = (req.get("user-agent") || "").slice(0, 500);

    const { error } = await supabase.from("whatsapp_clicks").insert({
      page_url: safePageUrl,
      referrer: safeReferrer,
      user_agent: userAgent || null,
      clicked_at: new Date().toISOString(),
    });

    if (error) {
      console.error("whatsapp_clicks insert error:", error);
      // Don't block the user opening WhatsApp because tracking failed.
      return res.status(202).json({ success: false, tracked: false });
    }

    return res.status(201).json({ success: true, tracked: true });
  } catch (err) {
    console.error("trackWhatsAppClick error:", err);
    return res.status(202).json({ success: false, tracked: false });
  }
}
