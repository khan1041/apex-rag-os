

"use client";

import { useEffect, useMemo, useState } from "react";
import { Save, CheckCircle2, AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

type LeadItem = {
  id: string;
  name: string;
  email: string;
  market: "USA" | "Australia" | "Italy";
  locale: "en" | "it";
  budget: number;
  status: "queued" | "triaged" | "duplicate_blocked" | "failed";
  tier: string | null;
  score: number | null;
  summary: string | null;
  draftReply: string | null;
  modelUsed: string;
  latencyMs: number;
  httpStatus: number;
  approvedAt: string | null;
  duplicateCount: number;
};

const SAMPLE_LEADS: LeadItem[] = [
  {
    id: "ld_01",
    name: "Elena Rossi",
    email: "elena@milano-estates.it",
    market: "Italy",
    locale: "it",
    budget: 650000,
    status: "triaged",
    tier: "hot",
    score: 92,
    summary: "Milan apartment inquiry.",
    draftReply: "Buongiorno Elena, abbiamo ricevuto la richiesta.",
    modelUsed: "openai/gpt-4o-mini",
    latencyMs: 640,
    httpStatus: 200,
    approvedAt: null,
    duplicateCount: 0,
  },
  {
    id: "ld_02",
    name: "Marcus Vance",
    email: "mvance@austinprop.com",
    market: "USA",
    locale: "en",
    budget: 410000,
    status: "duplicate_blocked",
    tier: "warm",
    score: 74,
    summary: "Duplicate blocked.",
    draftReply: "Hi Marcus, inquiry already logged.",
    modelUsed: "local_fallback",
    latencyMs: 0,
    httpStatus: 200,
    approvedAt: null,
    duplicateCount: 2,
  },
];

export default function InboxPage() {
  const [leads, setLeads] = useState<LeadItem[]>(SAMPLE_LEADS);
  const [filter, setFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(SAMPLE_LEADS[0].id);
  const [draftText, setDraftText] = useState(SAMPLE_LEADS[0].draftReply ?? "");
  const [feedback, setFeedback] = useState("");
  const [loadingApi, setLoadingApi] = useState(false);

  useEffect(() => {
    fetch("/api/leads")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.leads) && data.leads.length > 0) {
          setLeads(data.leads);
          setSelectedId(data.leads[0].id);
          setDraftText(data.leads[0].draftReply ?? "");
        }
      })
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    if (filter === "all") return leads;
    if (filter === "duplicates")
      return leads.filter((l) => l.status === "duplicate_blocked");
    return leads.filter((l) => l.tier === filter);
  }, [leads, filter]);

  const selected = useMemo(
    () => leads.find((l) => l.id === selectedId) ?? null,
    [leads, selectedId]
  );

  async function handleAction(action: "save_draft" | "approve_send") {
    if (!selected) return;
    setFeedback("");
    if (selected.approvedAt && action === "approve_send") {
      setFeedback("409 Conflict: Already approved.");
      return;
    }
    setLoadingApi(true);
    try {
      const res = await fetch(`/api/leads/${selected.id}/draft`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, draftReply: draftText }),
      });
      if (res.status === 409) {
        setFeedback("409 Conflict: Already approved on server.");
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data?.lead) {
          setLeads((prev) =>
            prev.map((x) => (x.id === data.lead.id ? data.lead : x))
          );
          setFeedback(
            action === "approve_send" ? "Approved & queued." : "Draft saved."
          );
          return;
        }
      }
      const nowIso = new Date().toISOString();
      setLeads((prev) =>
        prev.map((x) =>
          x.id === selected.id
            ? {
                ...x,
                draftReply: draftText,
                approvedAt: action === "approve_send" ? nowIso : x.approvedAt,
              }
            : x
        )
      );
      setFeedback("Preview updated (connect DB to persist).");
    } finally {
      setLoadingApi(false);
    }
  }

  return (
    <AppShell>
      <div className="animate-ops-reveal space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
          <h1 className="text-base font-medium">Lead Triage Inbox</h1>
          <div className="flex gap-1 rounded-sm border border-[var(--border)] bg-[var(--surface)] p-0.5">
            {["all", "hot", "warm", "cold", "duplicates"].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`cursor-pointer rounded-sm px-2.5 py-1 font-mono text-[11px] uppercase ${
                  filter === tab
                    ? "bg-[var(--surface-elevated)] text-[var(--text)]"
                    : "text-[var(--text-muted)]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_380px]">
          <div className="overflow-x-auto rounded-sm border border-[var(--border)] bg-[var(--surface)]">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--bg)] font-mono text-[11px] text-[var(--text-muted)] uppercase">
                  <th className="px-3 py-2">Lead</th>
                  <th className="px-3 py-2">Market</th>
                  <th className="px-3 py-2 text-right">Score</th>
                  <th className="px-3 py-2 text-right">Latency</th>
                  <th className="px-3 py-2">State</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((lead) => (
                  <tr
                    key={lead.id}
                    onClick={() => {
                      setSelectedId(lead.id);
                      setDraftText(lead.draftReply ?? "");
                      setFeedback("");
                    }}
                    className={`cursor-pointer border-b border-[var(--border)] last:border-b-0 ${
                      lead.id === selectedId
                        ? "bg-[var(--surface-elevated)]"
                        : "hover:bg-[var(--surface-elevated)]/50"
                    }`}
                  >
                    <td className="px-3 py-2.5 font-medium">{lead.name}</td>
                    <td className="px-3 py-2.5 font-mono text-[11px]">
                      {lead.market}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {lead.score ?? "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[var(--text-muted)]">
                      {lead.latencyMs}ms
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px]">
                      {lead.approvedAt ? "APPROVED" : lead.status.toUpperCase()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <section className="rounded-sm border border-[var(--border)] bg-[var(--surface)] p-4">
            {selected && (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                  <h2 className="text-sm font-medium">{selected.name}</h2>
                  <Badge>HTTP {selected.httpStatus}</Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  {selected.summary}
                </p>
                <Textarea
                  rows={5}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                />
                {feedback && (
                  <div className="flex items-center gap-1.5 rounded-sm border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 font-mono text-[11px]">
                    {feedback.includes("409") ? (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{feedback}</span>
                  </div>
                )}
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={loadingApi}
                    onClick={() => handleAction("save_draft")}
                    className="flex-1"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Save draft</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={loadingApi || Boolean(selected.approvedAt)}
                    onClick={() => handleAction("approve_send")}
                    className="flex-1"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{selected.approvedAt ? "Approved" : "Approve & send"}</span>
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}