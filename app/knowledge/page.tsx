

"use client";

import { useEffect, useState } from "react";
import { Database } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function KnowledgePage() {
  const [role, setRole] = useState<"ADMIN" | "AGENT">("ADMIN");
  const [email, setEmail] = useState("operator@apexagent.io");
  const [market, setMarket] = useState<"USA" | "Australia" | "Italy">("USA");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user?.email) setEmail(d.user.email);
        if (d?.user?.role === "ADMIN" || d?.user?.role === "AGENT") {
          setRole(d.user.role);
        }
      })
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    try {
      const res = await fetch("/api/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ market, title, content }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setMsg(`Indexed chunk #${data.id ?? "new"} for ${market}.`);
        setTitle("");
        setContent("");
      } else {
        setMsg(data?.error || `Error ${res.status}`);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell userEmail={email} userRole={role}>
      <form
        onSubmit={handleSubmit}
        className="animate-ops-reveal max-w-2xl space-y-3 rounded-sm border border-[var(--border)] bg-[var(--surface)] p-4"
      >
        <h1 className="text-base font-medium">Knowledge Base</h1>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[180px_1fr]">
          <select
            value={market}
            onChange={(e) =>
              setMarket(e.target.value as "USA" | "Australia" | "Italy")
            }
            className="h-9 rounded-sm border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs"
          >
            <option value="USA">USA</option>
            <option value="Australia">Australia</option>
            <option value="Italy">Italy</option>
          </select>
          <Input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Document title"
          />
        </div>
        <Textarea
          required
          rows={6}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Verified policy chunk..."
        />
        {msg && (
          <div className="rounded-sm border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 font-mono text-[11px]">
            {msg}
          </div>
        )}
        <Button type="submit" size="sm" disabled={saving}>
          <Database className="h-3.5 w-3.5" />
          <span>{saving ? "Embedding..." : "Ingest chunk"}</span>
        </Button>
      </form>
    </AppShell>
  );
}