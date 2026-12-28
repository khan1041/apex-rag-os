
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { runRagAgent } from "@/lib/rag-agent";

const CreateLeadSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().default(""),
  market: z.enum(["USA", "Australia", "Italy"]).default("USA"),
  locale: z.enum(["en", "it"]).default("en"),
  source: z.string().trim().max(60).default("web_funnel"),
  budget: z.coerce.number().int().min(0).max(100_000_000).default(0),
  timeline: z.string().trim().max(80).default("30 days"),
  message: z.string().trim().max(2000).default(""),
});

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const status = req.nextUrl.searchParams.get("status");
  const valid = status && ["queued", "triaged", "duplicate_blocked", "failed"].includes(status);
  const leads = await prisma.lead.findMany({
    where: valid ? { status: status as "queued" | "triaged" | "duplicate_blocked" | "failed" } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return NextResponse.json({ leads });
}

export async function POST(req: NextRequest) {
  const parsed = CreateLeadSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Validation failed" }, { status: 400 });

  const input = parsed.data;
  const dedupeKey = (input.email || input.phone || input.name).toLowerCase();

  const existing = await prisma.lead.findFirst({ where: { dedupeKey }, orderBy: { createdAt: "desc" } });
  if (existing) {
    const updated = await prisma.lead.update({
      where: { id: existing.id },
      data: { duplicateCount: { increment: 1 }, status: "duplicate_blocked", httpStatus: 200, latencyMs: 0 },
    });
    return NextResponse.json({ lead: updated, deduplicated: true }, { status: 200 });
  }

  const created = await prisma.lead.create({ data: { ...input, dedupeKey, status: "queued" } });

  try {
    const rag = await runRagAgent(input);
    const triaged = await prisma.lead.update({
      where: { id: created.id },
      data: {
        status: "triaged",
        tier: rag.data.tier,
        score: rag.data.score,
        summary: rag.data.summary,
        draftReply: rag.data.draftReply,
        nextAction: rag.data.nextAction,
        citations: rag.citations,
        modelUsed: rag.meta.modelUsed,
        fallbackUsed: rag.meta.fallbackUsed,
        latencyMs: rag.meta.latencyMs,
        httpStatus: 200,
        lastError: rag.meta.lastError,
      },
    });
    return NextResponse.json({ lead: triaged, deduplicated: false }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message.slice(0, 300) : "Agent failed";
    const failed = await prisma.lead.update({
      where: { id: created.id },
      data: { status: "failed", httpStatus: 502, fallbackUsed: true, lastError: msg },
    });
    return NextResponse.json({ lead: failed, warning: msg }, { status: 202 });
  }
}

