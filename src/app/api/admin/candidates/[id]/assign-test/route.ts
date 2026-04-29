import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { changeCandidateStatus } from "@/lib/status";
import { STATUSES, type Status } from "@/lib/workflow";

const schema = z.object({ questionSetId: z.string().min(1) });

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  const { questionSetId } = parsed.data;

  const [candidate, set] = await Promise.all([
    prisma.candidateProfile.findUnique({
      where: { id },
      include: { testAssignment: true },
    }),
    prisma.questionSet.findUnique({ where: { id: questionSetId } }),
  ]);
  if (!candidate) {
    return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
  }
  if (!set) {
    return NextResponse.json(
      { error: "Question set not found" },
      { status: 404 }
    );
  }

  if (candidate.testAssignment?.submittedAt) {
    return NextResponse.json(
      {
        error:
          "Candidate has already submitted Round 1; cannot reassign a question set.",
      },
      { status: 409 }
    );
  }

  await prisma.$transaction(async (tx) => {
    if (candidate.testAssignment) {
      // Wipe stale answers if they had started but not submitted, then update.
      await tx.candidateAnswer.deleteMany({
        where: { assignmentId: candidate.testAssignment.id },
      });
      await tx.candidateTestAssignment.update({
        where: { id: candidate.testAssignment.id },
        data: {
          questionSetId,
          startedAt: null,
          submittedAt: null,
          assignedAt: new Date(),
        },
      });
    } else {
      await tx.candidateTestAssignment.create({
        data: { candidateId: candidate.id, questionSetId },
      });
    }
  });

  if (
    (candidate.status as Status) === STATUSES.APPLIED ||
    (candidate.status as Status) === STATUSES.ON_HOLD
  ) {
    await changeCandidateStatus({
      candidateId: candidate.id,
      toStatus: STATUSES.ROUND_1_ASSIGNED,
      changedById: admin.id,
      note: `Assigned ${set.name}`,
    });
  }

  return NextResponse.json({ ok: true });
}
