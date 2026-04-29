import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireEvaluator } from "@/lib/auth";
import { round2Schema } from "@/lib/validators";
import { ROLES, ROUND_TYPES, STATUSES, type Status } from "@/lib/workflow";
import { changeCandidateStatus } from "@/lib/status";

export async function POST(req: Request) {
  const user = await requireEvaluator();
  const body = await req.json().catch(() => null);
  const parsed = round2Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const data = parsed.data;

  const candidate = await prisma.candidateProfile.findUnique({
    where: { id: data.candidateId },
    include: {
      evaluatorAssignments: {
        where: { evaluatorId: user.id, round: ROUND_TYPES.ROUND_2 },
      },
    },
  });
  if (!candidate) {
    return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
  }
  const isAdmin = user.role === ROLES.ADMIN;
  if (candidate.evaluatorAssignments.length === 0 && !isAdmin) {
    return NextResponse.json({ error: "Not assigned" }, { status: 403 });
  }

  await prisma.evaluationRound2.upsert({
    where: {
      candidateId_evaluatorId: {
        candidateId: data.candidateId,
        evaluatorId: user.id,
      },
    },
    create: {
      candidateId: data.candidateId,
      evaluatorId: user.id,
      evaluatorRole: data.evaluatorRole,
      dsaRating: data.dsaRating,
      dsaComment: data.dsaComment || null,
      designThinkingRating: data.designThinkingRating,
      designThinkingComment: data.designThinkingComment || null,
      resumeRating: data.resumeRating,
      resumeComment: data.resumeComment || null,
      communicationRating: data.communicationRating,
      communicationComment: data.communicationComment || null,
      ownershipRating: data.ownershipRating,
      ownershipComment: data.ownershipComment || null,
      collaborationRating: data.collaborationRating,
      collaborationComment: data.collaborationComment || null,
      learningMindsetRating: data.learningMindsetRating,
      learningMindsetComment: data.learningMindsetComment || null,
      teamFitRating: data.teamFitRating,
      teamFitComment: data.teamFitComment || null,
      recommendation: data.recommendation,
      notes: data.notes || null,
    },
    update: {
      evaluatorRole: data.evaluatorRole,
      dsaRating: data.dsaRating,
      dsaComment: data.dsaComment || null,
      designThinkingRating: data.designThinkingRating,
      designThinkingComment: data.designThinkingComment || null,
      resumeRating: data.resumeRating,
      resumeComment: data.resumeComment || null,
      communicationRating: data.communicationRating,
      communicationComment: data.communicationComment || null,
      ownershipRating: data.ownershipRating,
      ownershipComment: data.ownershipComment || null,
      collaborationRating: data.collaborationRating,
      collaborationComment: data.collaborationComment || null,
      learningMindsetRating: data.learningMindsetRating,
      learningMindsetComment: data.learningMindsetComment || null,
      teamFitRating: data.teamFitRating,
      teamFitComment: data.teamFitComment || null,
      recommendation: data.recommendation,
      notes: data.notes || null,
    },
  });

  // Move candidate forward when at least one evaluator submits, but only when
  // currently scheduled. Admin can manually move further.
  const status = candidate.status as Status;
  if (status === STATUSES.ROUND_2_SCHEDULED) {
    try {
      await changeCandidateStatus({
        candidateId: candidate.id,
        toStatus: STATUSES.ROUND_2_COMPLETED,
        changedById: user.id,
        note: `Round 2 evaluated by ${user.fullName}`,
      });
    } catch {
      // Ignore invalid transitions.
    }
  }

  return NextResponse.json({ ok: true });
}
