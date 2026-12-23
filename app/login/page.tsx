"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.message || "Unable to sign in.");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f8ff] px-5 py-10 text-slate-900">
      <div className="w-full max-w-[420px] rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-blue-950/5">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1555bd] text-2xl font-black text-white">
            L
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#102c62]">
              LeadForge
            </h1>
            <p className="text-xs text-slate-500">
              Private workspace
            </p>
          </div>
        </div>

        <div className="mb-7">
          <h2 className="text-2xl font-bold text-[#102c62]">
            Welcome back
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Enter your password to access your LeadForge workspace.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Workspace password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !password}
            className="flex h-12 w-full items-center justify-center rounded-xl bg-[#1555bd] text-sm font-bold text-white transition hover:bg-[#10479f] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Verifying..." : "Access workspace"}
          </button>
        </form>

        <p className="mt-7 text-center text-xs text-slate-400">
          Private access · LeadForge
        </p>
      </div>
    </main>
  );
}
