import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Server-side Supabase client (service role). Never expose this key to the frontend.
export const supabase =
  url && key
    ? createClient(url, key, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
    : null;

export function requireSupabase(res) {
  if (!supabase) {
    res.status(500).json({
      success: false,
      error:
        "Supabase is not configured (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).",
    });
    return false;
  }
  return true;
}
