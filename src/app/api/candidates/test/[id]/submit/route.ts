import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireCandidate } from "@/lib/auth";
import { computeRound1Score, recomputeRound1Ranks } from "@/lib/scoring";
import { changeCandidateStatus } from "@/lib/status";
import { STATUSES } from "@/lib/workflow";

const submitSchema = z.object({
  answers: z.record(z.string(), z.string()),
  autoSubmitted: z.boolean().optional().default(false),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireCandidate();
  const { id } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  const { answers, autoSubmitted } = parsed.data;

  const assignment = await prisma.candidateTestAssignment.findUnique({
    where: { id },
    include: {
      candidate: true,
      questionSet: { include: { questions: { include: { options: true } } } },
    },
  });
  if (!assignment) {
    return NextResponse.json({ error: "Assignment not found" }, { status: 404 });
  }
  if (assignment.candidate.userId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (assignment.submittedAt) {
    return NextResponse.json(
      { error: "Test already submitted" },
      { status: 409 }
    );
  }
  if (assignment.candidate.status !== STATUSES.ROUND_1_ASSIGNED) {
    return NextResponse.json(
      { error: "Test is not active for your status" },
      { status: 409 }
    );
  }

  const validQuestionIds = new Set(
    assignment.questionSet.questions.map((q) => q.id)
  );
  const validOptionsByQuestion = new Map<string, Set<string>>();
  for (const q of assignment.questionSet.questions) {
    validOptionsByQuestion.set(q.id, new Set(q.options.map((o) => o.id)));
  }

  await prisma.$transaction(async (tx) => {
    await tx.candidateAnswer.deleteMany({ where: { assignmentId: id } });
    const rows = [];
    for (const q of assignment.questionSet.questions) {
      const selected = answers[q.id];
      if (selected && !validOptionsByQuestion.get(q.id)?.has(selected)) {
        // Drop invalid option ids silently rather than failing the submission.
        rows.push({ assignmentId: id, questionId: q.id, selectedOptionId: null });
        continue;
      }
      rows.push({
        assignmentId: id,
        questionId: q.id,
        selectedOptionId: selected ?? null,
      });
    }
    if (rows.length) {
      await tx.candidateAnswer.createMany({ data: rows });
    }
    await tx.candidateTestAssignment.update({
      where: { id },
      data: { submittedAt: new Date() },
    });
  });

  // Compute and persist score (this also writes per-answer correctness).
  const score = await computeRound1Score(id);
  const config = await prisma.appConfig.findUnique({ where: { id: "singleton" } });
  const cutoffPct = config?.round1CutoffPct ?? 60;
  const passed = score.percentage >= cutoffPct;

  await prisma.round1Result.upsert({
    where: { assignmentId: id },
    create: {
      assignmentId: id,
      candidateId: assignment.candidateId,
      totalMarks: score.totalMarks,
      scoredMarks: score.scoredMarks,
      percentage: score.percentage,
      categoryBreakdown: JSON.stringify(score.categoryBreakdown),
      passed,
    },
    update: {
      totalMarks: score.totalMarks,
      scoredMarks: score.scoredMarks,
      percentage: score.percentage,
      categoryBreakdown: JSON.stringify(score.categoryBreakdown),
      passed,
    },
  });

  await recomputeRound1Ranks();

  await changeCandidateStatus({
    candidateId: assignment.candidateId,
    toStatus: STATUSES.ROUND_1_COMPLETED,
    note: autoSubmitted ? "Auto-submitted (timer ended)" : "Submitted by candidate",
  });

  return NextResponse.json({ ok: true, percentage: score.percentage });
}
