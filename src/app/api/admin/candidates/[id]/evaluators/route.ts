import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { ROUND_TYPES } from "@/lib/workflow";

const schema = z.object({
  evaluatorId: z.string().min(1),
  round: z.enum([ROUND_TYPES.ROUND_2, ROUND_TYPES.FINAL_PANEL]),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await requireAdmin();
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  const evaluator = await prisma.user.findUnique({
    where: { id: parsed.data.evaluatorId },
  });
  if (!evaluator || evaluator.role !== "EVALUATOR") {
    return NextResponse.json({ error: "Evaluator not found" }, { status: 404 });
  }
  await prisma.evaluatorAssignment.upsert({
    where: {
      candidateId_evaluatorId_round: {
        candidateId: id,
        evaluatorId: parsed.data.evaluatorId,
        round: parsed.data.round,
      },
    },
    create: {
      candidateId: id,
      evaluatorId: parsed.data.evaluatorId,
      round: parsed.data.round,
    },
    update: {},
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await requireAdmin();
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  await prisma.evaluatorAssignment.deleteMany({
    where: {
      candidateId: id,
      evaluatorId: parsed.data.evaluatorId,
      round: parsed.data.round,
    },
  });
  return NextResponse.json({ ok: true });
}
