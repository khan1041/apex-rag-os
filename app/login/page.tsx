
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@apexagent.io");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Invalid email or password.");
        return;
      }
      router.push("/inbox");
      router.refresh();
    } catch {
      setError("Network error. Check server status.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4">
      <div className="animate-ops-reveal w-full max-w-[360px] rounded-sm border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="mb-6 border-b border-[var(--border)] pb-4">
          <div className="flex items-center gap-1.5 font-mono text-[11px] tracking-widest text-[var(--text-muted)] uppercase">
            <Lock className="h-3 w-3" />
            <span>LeadPulse OS</span>
          </div>
          <h1 className="mt-1 text-lg font-medium tracking-tight text-[var(--text)]">
            Operator Sign In
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Restricted access. Sessions are verified via httpOnly cookie.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]"
            >
              Work Email
            </label>
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]"
            >
              Password
            </label>
            <Input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="rounded-sm border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3 py-2 text-xs text-[#f29b9d]">
              {error}
            </div>
          )}

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Verifying..." : "Sign in"}
          </Button>
        </form>
      </div>
    </main>
  );
}