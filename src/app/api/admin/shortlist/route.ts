import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { changeCandidateStatus } from "@/lib/status";
import { recomputeRound1Ranks } from "@/lib/scoring";
import { STATUSES, type Status } from "@/lib/workflow";

const schema = z.object({
  cutoffPct: z.number().int().min(0).max(100),
  topN: z.number().int().min(1).max(500),
  rejectRest: z.boolean().optional().default(false),
});

export async function POST(req: Request) {
  const admin = await requireAdmin();
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const { cutoffPct, topN, rejectRest } = parsed.data;

  await prisma.appConfig.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", round1CutoffPct: cutoffPct, shortlistTopN: topN },
    update: { round1CutoffPct: cutoffPct, shortlistTopN: topN },
  });

  await recomputeRound1Ranks();

  // Update pass flag based on cutoff and clear previous shortlist on results
  // tied to candidates whose status hasn't yet progressed beyond Round 1.
  const allResults = await prisma.round1Result.findMany({
    orderBy: [{ percentage: "desc" }, { scoredMarks: "desc" }],
    include: { candidate: true },
  });

  let shortlistedCount = 0;
  let rejectedCount = 0;

  await prisma.$transaction(
    allResults.map((r) =>
      prisma.round1Result.update({
        where: { id: r.id },
        data: { passed: r.percentage >= cutoffPct, shortlisted: false },
      })
    )
  );

  // Pick top-N from those who pass the cutoff.
  const eligible = allResults.filter((r) => r.percentage >= cutoffPct);
  const top = eligible.slice(0, topN);
  const topIds = new Set(top.map((r) => r.id));
  await prisma.$transaction(
    Array.from(topIds).map((id) =>
      prisma.round1Result.update({
        where: { id },
        data: { shortlisted: true },
      })
    )
  );
  shortlistedCount = topIds.size;

  // Move shortlisted candidates' status to ROUND_1_SHORTLISTED, but only when
  // their current status allows the transition (i.e. they're still at
  // ROUND_1_COMPLETED or ROUND_1_ASSIGNED having just submitted).
  for (const r of top) {
    const status = r.candidate.status as Status;
    if (
      status === STATUSES.ROUND_1_COMPLETED ||
      status === STATUSES.ON_HOLD
    ) {
      try {
        await changeCandidateStatus({
          candidateId: r.candidateId,
          toStatus: STATUSES.ROUND_1_SHORTLISTED,
          changedById: admin.id,
          note: `Top ${topN}, cutoff ${cutoffPct}%`,
        });
      } catch {
        // Skip if not in a transitionable state.
      }
    }
  }

  if (rejectRest) {
    for (const r of allResults) {
      if (topIds.has(r.id)) continue;
      const status = r.candidate.status as Status;
      if (status === STATUSES.ROUND_1_COMPLETED) {
        try {
          await changeCandidateStatus({
            candidateId: r.candidateId,
            toStatus: STATUSES.REJECTED,
            changedById: admin.id,
            note:
              r.percentage < cutoffPct
                ? `Below ${cutoffPct}% cutoff`
                : `Outside top ${topN}`,
          });
          rejectedCount += 1;
        } catch {
          // Ignore invalid transitions.
        }
      }
    }
  }

  return NextResponse.json({ ok: true, shortlistedCount, rejectedCount });
}
