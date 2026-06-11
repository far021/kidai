"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SparkAvatar } from "@kidai/ui";

export default function ChildLoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          parentEmail: form.get("parentEmail"),
          childName: form.get("childName"),
          pin: form.get("pin"),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Something went wrong — check with your parent!");
        return;
      }
      router.push("/chat");
    } catch {
      setError("Cannot connect right now — ask a grown-up for help");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-violet-50 px-4">
      <div className="mb-6 flex flex-col items-center gap-3">
        <SparkAvatar size={64} />
        <h1 className="text-3xl font-bold text-violet-700">Hi! I&apos;m Spark</h1>
        <p className="text-xl text-gray-600">Let&apos;s get you signed in!</p>
      </div>

      <div className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-sm">
        {error && (
          <div className="mb-5 rounded-2xl bg-red-50 px-4 py-3 text-lg text-red-700">{error}</div>
        )}

        <form onSubmit={(e) => { void handleLogin(e); }} className="space-y-5">
          <div>
            <label
              htmlFor="parentEmail"
              className="mb-2 block text-lg font-semibold text-gray-700"
            >
              Parent&apos;s email
            </label>
            <input
              id="parentEmail"
              name="parentEmail"
              type="email"
              required
              autoComplete="email"
              placeholder="mum@example.com"
              className="w-full rounded-2xl border-2 border-violet-200 px-4 py-3 text-lg focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="childName"
              className="mb-2 block text-lg font-semibold text-gray-700"
            >
              Your name
            </label>
            <input
              id="childName"
              name="childName"
              type="text"
              required
              autoComplete="given-name"
              placeholder="Alex"
              className="w-full rounded-2xl border-2 border-violet-200 px-4 py-3 text-lg focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="pin" className="mb-2 block text-lg font-semibold text-gray-700">
              Your PIN
            </label>
            <input
              id="pin"
              name="pin"
              type="password"
              inputMode="numeric"
              required
              autoComplete="current-password"
              placeholder="••••"
              className="w-full rounded-2xl border-2 border-violet-200 px-4 py-3 text-lg tracking-widest focus:border-violet-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-violet-600 py-3.5 text-xl font-bold text-white hover:bg-violet-700 disabled:opacity-50"
          >
            {loading ? "Just a moment…" : "Start chatting! 🚀"}
          </button>
        </form>
      </div>
    </main>
  );
}
