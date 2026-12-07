import { supabase } from "../lib/supabase.js";

/**
 * Admin auth: expects `Authorization: Bearer <supabase-access-token>`.
 * Verifies the token with Supabase Auth and checks the email against ADMIN_EMAILS.
 * (Uses Supabase so we don't add a second auth system; the doctor dashboard already uses it.)
 */
export async function requireAdmin(req, res, next) {
  try {
    const auth = req.headers.authorization || "";
    if (!auth.toLowerCase().startsWith("bearer ")) {
      return res.status(401).json({ success: false, error: "Authentication required." });
    }

    if (!supabase) {
      return res.status(500).json({ success: false, error: "Supabase not configured." });
    }

    const token = auth.slice(7).trim();
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ success: false, error: "Invalid or expired session." });
    }

    const allowed = (process.env.ADMIN_EMAILS || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const email = (data.user.email || "").toLowerCase().trim();
    if (allowed.length === 0) {
      return res.status(500).json({
        success: false,
        error: "ADMIN_EMAILS is not configured on the server.",
      });
    }
    if (!email || !allowed.includes(email)) {
      return res.status(403).json({ success: false, error: "Not allowed." });
    }

    req.adminUser = { id: data.user.id, email };
    next();
  } catch (err) {
    next(err);
  }
}
