

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

const DraftSchema = z.object({
  action: z.enum(["save_draft", "approve_send"]),
  draftReply: z.string().trim().min(1).max(600).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const parsed = DraftSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Validation failed" }, { status: 400 });

  const existing = await prisma.lead.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  const nextDraft = parsed.data.draftReply ?? existing.draftReply;
  if (!nextDraft) return NextResponse.json({ error: "No draft available" }, { status: 409 });

  if (parsed.data.action === "save_draft") {
    const updated = await prisma.lead.update({ where: { id }, data: { draftReply: nextDraft } });
    return NextResponse.json({ lead: updated, state: "draft_saved" });
  }

  const approved = await prisma.lead.updateMany({
    where: { id, approvedAt: null },
    data: { draftReply: nextDraft, approvedAt: new Date(), deliveryStatus: "queued_for_dispatch" },
  });

  if (approved.count === 0) {
    return NextResponse.json({ error: "Already approved", alreadySent: true }, { status: 409 });
  }

  const updated = await prisma.lead.findUnique({ where: { id } });
  return NextResponse.json({ lead: updated, state: "approved" });
}

