"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowser } from "@/lib/whatsapp-admin";
import { getErrorMessage } from "@/lib/errors";

export default function AdminWhatsAppLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const supabase = getSupabaseBrowser();
      const { error: err } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (err) throw err;
      router.push("/admin/health-screenings");
      router.refresh();
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Login failed."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#FAF8F1] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#65736D]">Admin</p>
        <h1 className="mt-2 text-2xl font-bold text-[#173F35]">Admin Dashboard Login</h1>
        <p className="text-sm text-gray-500 mt-2 mb-8">
          Sign in with the Supabase Auth user allowed in server <code>ADMIN_EMAILS</code>. You will be taken to the health screening records dashboard.
        </p>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label htmlFor="email" className="block mb-2 text-sm font-medium text-[#36594E]">Email</label>
            <input
              id="email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border border-gray-300 outline-none focus:border-[#173F35] focus:ring-1 focus:ring-[#173F35]"
            />
          </div>
          <div>
            <label htmlFor="password" className="block mb-2 text-sm font-medium text-[#36594E]">Password</label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border border-gray-300 outline-none focus:border-[#173F35] focus:ring-1 focus:ring-[#173F35]"
            />
          </div>

          {error && <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-xl bg-[#173F35] text-white font-semibold hover:opacity-90 disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </main>
  );
}
