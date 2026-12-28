

"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";

type LogRow = {
  id: string;
  market: string;
  modelUsed: string;
  fallbackUsed: boolean;
  latencyMs: number;
  httpStatus: number;
  lastError: string;
};

const SAMPLE: LogRow[] = [
  {
    id: "ld_01",
    market: "Italy",
    modelUsed: "openai/gpt-4o-mini",
    fallbackUsed: false,
    latencyMs: 640,
    httpStatus: 200,
    lastError: "",
  },
  {
    id: "ld_02",
    market: "USA",
    modelUsed: "local_fallback",
    fallbackUsed: true,
    latencyMs: 0,
    httpStatus: 200,
    lastError: "dedupeKey matched",
  },
];

export default function LogsPage() {
  const [rows, setRows] = useState<LogRow[]>(SAMPLE);
  useEffect(() => {
    fetch("/api/leads")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.leads) && d.leads.length) setRows(d.leads);
      })
      .catch(() => {});
  }, []);

  return (
    <AppShell>
      <div className="animate-ops-reveal space-y-4">
        <h1 className="text-base font-medium">Execution Logs</h1>
        <div className="overflow-x-auto rounded-sm border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--bg)] font-mono text-[11px] text-[var(--text-muted)] uppercase">
                <th className="px-3 py-2">Lead ID</th>
                <th className="px-3 py-2">Market</th>
                <th className="px-3 py-2">Model</th>
                <th className="px-3 py-2">Fallback</th>
                <th className="px-3 py-2 text-right">HTTP</th>
                <th className="px-3 py-2 text-right">Latency</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-[var(--border)] last:border-b-0 font-mono text-[11px]"
                >
                  <td className="px-3 py-2">{r.id}</td>
                  <td className="px-3 py-2">{r.market}</td>
                  <td className="px-3 py-2">{r.modelUsed}</td>
                  <td className="px-3 py-2">{r.fallbackUsed ? "YES" : "NO"}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {r.httpStatus}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-[var(--text-muted)]">
                    {r.latencyMs}ms
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}