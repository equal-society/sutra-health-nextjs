"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function getSupabaseBrowser() {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  }
  client = createClient(url, key);
  return client;
}

export function getBackendUrl() {
  return (process.env.NEXT_PUBLIC_BACKEND_URL || "").replace(/\/$/, "");
}

export async function adminFetch(path: string, init: RequestInit = {}) {
  const backend = getBackendUrl();
  if (!backend) throw new Error("NEXT_PUBLIC_BACKEND_URL is not configured.");

  const supabase = getSupabaseBrowser();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Not signed in.");

  const headers = new Headers(init.headers || {});
  headers.set("Authorization", `Bearer ${token}`);
  if (!headers.has("Content-Type") && init.body) headers.set("Content-Type", "application/json");

  const res = await fetch(`${backend}${path}`, { ...init, headers, cache: "no-store" });
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.success === false) {
    const message = json?.error || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return json;
}
