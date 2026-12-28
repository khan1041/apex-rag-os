

"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Market = "USA" | "Australia" | "Italy";
type Locale = "en" | "it";

export default function FunnelPage() {
  const [market, setMarket] = useState<Market>("USA");
  const [locale, setLocale] = useState<Locale>("en");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [budget, setBudget] = useState("250000");
  const [timeline, setTimeline] = useState("30 days");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setResult("");
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          market,
          locale,
          source: "web_funnel",
          budget: Number(budget) || 0,
          timeline,
          message,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 200 && data?.deduplicated) {
        setResult("Duplicate inquiry detected and blocked by dedupeKey guard.");
        return;
      }
      if (res.ok) {
        setResult(
          `Logged (${data?.lead?.status ?? "queued"}). Draft queued for human approval.`
        );
        setMessage("");
        return;
      }
      setResult(data?.error || "Submission rejected.");
    } catch {
      setResult("Network error (DB/API not connected yet).");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="mx-auto flex h-14 max-w-5xl items-center justify-between border-b border-[var(--border)] px-5">
        <div className="font-mono text-xs tracking-wider uppercase">
          LeadPulse OS
        </div>
        <Link
          href="/login"
          className="inline-flex items-center gap-1 rounded-sm border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-mono text-xs hover:bg-[var(--surface-elevated)]"
        >
          <span>Operator Console</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </header>

      <section className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-5 py-12 lg:grid-cols-[1fr_420px]">
        <div className="animate-ops-reveal space-y-5">
          <p className="font-mono text-[11px] tracking-widest text-[var(--text-muted)] uppercase">
            Inbound Intake · Human-Approved Dispatch
          </p>
          <h1 className="text-3xl leading-tight font-medium tracking-tight">
            Grounded triage for high-intent leads across USA, Australia, and
            Italy.
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[var(--text-muted)]">
            Every submission passes deduplication, pgvector knowledge retrieval,
            and structured draft generation.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="animate-ops-reveal space-y-3.5 rounded-sm border border-[var(--border)] bg-[var(--surface)] p-5"
        >
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={market}
              onChange={(e) => {
                const m = e.target.value as Market;
                setMarket(m);
                setLocale(m === "Italy" ? "it" : "en");
              }}
              className="h-9 rounded-sm border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs"
            >
              <option value="USA">USA</option>
              <option value="Australia">Australia</option>
              <option value="Italy">Italy</option>
            </select>
            <select
              value={locale}
              onChange={(e) => setLocale(e.target.value as Locale)}
              className="h-9 rounded-sm border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs"
            >
              <option value="en">English (en)</option>
              <option value="it">Italiano (it)</option>
            </select>
          </div>

          <Input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
            />
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <Input
              type="number"
              min={0}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="font-mono tabular-nums"
            />
            <Input
              value={timeline}
              onChange={(e) => setTimeline(e.target.value)}
            />
          </div>
          <Textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Inquiry notes"
          />
          {result && (
            <div className="rounded-sm border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 font-mono text-[11px]">
              {result}
            </div>
          )}
          <Button type="submit" disabled={submitting} className="w-full">
            <Send className="h-3.5 w-3.5" />
            <span>{submitting ? "Submitting..." : "Submit inquiry"}</span>
          </Button>
        </form>
      </section>
    </main>
  );
}