
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Inbox, Database, ScrollText, LogOut, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

type AppShellProps = {
  children: React.ReactNode;
  userEmail?: string;
  userRole?: "ADMIN" | "AGENT";
};

const NAV_ITEMS = [
  { href: "/inbox", label: "Inbox", icon: Inbox },
  { href: "/knowledge", label: "Knowledge", icon: Database },
  { href: "/logs", label: "Logs", icon: ScrollText },
];

export function AppShell({
  children,
  userEmail = "operator@apexagent.io",
  userRole = "ADMIN",
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <aside className="flex w-56 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)]">
        <div className="border-b border-[var(--border)] px-4 py-3.5">
          <div className="font-mono text-[11px] tracking-widest text-[var(--text-muted)] uppercase">
            LeadPulse OS
          </div>
          <div className="mt-0.5 text-xs font-medium text-[var(--text)]">
            Ops Console
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 p-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-sm px-3 py-2 text-xs font-medium transition-colors ${
                  active
                    ? "border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-elevated)]/60 hover:text-[var(--text)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[var(--border)] p-3">
          <div className="truncate font-mono text-[11px] text-[var(--text)]">
            {userEmail}
          </div>
          <div className="mt-1.5 flex items-center justify-between">
            <Badge>{userRole}</Badge>
            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut}
              className="inline-flex cursor-pointer items-center gap-1 font-mono text-[11px] text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-50"
            >
              <LogOut className="h-3 w-3" />
              <span>{signingOut ? "..." : "Sign out"}</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-5 font-mono text-[11px] text-[var(--text-muted)]">
          <span>MARKETS: USA · AUSTRALIA · ITALY</span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            HUMAN-IN-THE-LOOP LOCKED
          </span>
        </header>

        <main className="min-w-0 flex-1 p-5">{children}</main>
      </div>
    </div>
  );
}