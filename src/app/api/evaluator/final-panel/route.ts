import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireEvaluator } from "@/lib/auth";
import { finalPanelSchema } from "@/lib/validators";
import { ROLES, ROUND_TYPES, STATUSES, type Status } from "@/lib/workflow";
import { changeCandidateStatus } from "@/lib/status";

export async function POST(req: Request) {
  const user = await requireEvaluator();
  const body = await req.json().catch(() => null);
  const parsed = finalPanelSchema.safeParse(body);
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
        where: { evaluatorId: user.id, round: ROUND_TYPES.FINAL_PANEL },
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

  await prisma.finalPanelEvaluation.upsert({
    where: {
      candidateId_evaluatorId: {
        candidateId: data.candidateId,
        evaluatorId: user.id,
      },
    },
    create: {
      candidateId: data.candidateId,
      evaluatorId: user.id,
      companyAwarenessRating: data.companyAwarenessRating,
      companyAwarenessComment: data.companyAwarenessComment || null,
      motivationRating: data.motivationRating,
      motivationComment: data.motivationComment || null,
      brandAlignmentRating: data.brandAlignmentRating,
      brandAlignmentComment: data.brandAlignmentComment || null,
      professionalismRating: data.professionalismRating,
      professionalismComment: data.professionalismComment || null,
      communicationConfidenceRating: data.communicationConfidenceRating,
      communicationConfidenceComment: data.communicationConfidenceComment || null,
      finalSuitabilityRating: data.finalSuitabilityRating,
      finalSuitabilityComment: data.finalSuitabilityComment || null,
      finalDecision: data.finalDecision,
      notes: data.notes || null,
    },
    update: {
      companyAwarenessRating: data.companyAwarenessRating,
      companyAwarenessComment: data.companyAwarenessComment || null,
      motivationRating: data.motivationRating,
      motivationComment: data.motivationComment || null,
      brandAlignmentRating: data.brandAlignmentRating,
      brandAlignmentComment: data.brandAlignmentComment || null,
      professionalismRating: data.professionalismRating,
      professionalismComment: data.professionalismComment || null,
      communicationConfidenceRating: data.communicationConfidenceRating,
      communicationConfidenceComment: data.communicationConfidenceComment || null,
      finalSuitabilityRating: data.finalSuitabilityRating,
      finalSuitabilityComment: data.finalSuitabilityComment || null,
      finalDecision: data.finalDecision,
      notes: data.notes || null,
    },
  });

  const status = candidate.status as Status;
  if (status === STATUSES.FINAL_PANEL_SCHEDULED) {
    try {
      await changeCandidateStatus({
        candidateId: candidate.id,
        toStatus: STATUSES.FINAL_PANEL_COMPLETED,
        changedById: user.id,
        note: `Final panel evaluated by ${user.fullName}`,
      });
    } catch {
      // Ignore invalid transitions.
    }
  }

  return NextResponse.json({ ok: true });
}
