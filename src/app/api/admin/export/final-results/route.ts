import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { toCsv } from "@/lib/utils";

export async function GET() {
  await requireAdmin();
  const candidates = await prisma.candidateProfile.findMany({
    include: {
      user: true,
      round1Result: true,
      round2Evaluations: { include: { evaluator: true } },
      finalEvaluations: { include: { evaluator: true } },
    },
    orderBy: { appliedAt: "asc" },
  });

  const rows = candidates.map((c) => {
    const r2avg =
      c.round2Evaluations.length === 0
        ? ""
        : Math.round(
            (c.round2Evaluations.reduce((sum, e) => {
              const total =
                e.dsaRating +
                e.designThinkingRating +
                e.resumeRating +
                e.communicationRating +
                e.ownershipRating +
                e.collaborationRating +
                e.learningMindsetRating +
                e.teamFitRating;
              return sum + total / 8;
            }, 0) /
              c.round2Evaluations.length) *
              100
          ) / 100;
    const r2recs = c.round2Evaluations
      .map((e) => `${e.evaluator.fullName}:${e.recommendation}`)
      .join("; ");
    const finalDecisions = c.finalEvaluations
      .map((e) => `${e.evaluator.fullName}:${e.finalDecision}`)
      .join("; ");
    return {
      name: c.user.fullName,
      email: c.user.email,
      college: c.college,
      status: c.status,
      r1Pct: c.round1Result?.percentage ?? "",
      r1Rank: c.round1Result?.rank ?? "",
      r2AvgRating: r2avg,
      r2Recommendations: r2recs,
      finalDecisions,
    };
  });

  const csv = toCsv(rows, [
    { key: "name", header: "Name" },
    { key: "email", header: "Email" },
    { key: "college", header: "College" },
    { key: "status", header: "Status" },
    { key: "r1Pct", header: "R1 %" },
    { key: "r1Rank", header: "R1 Rank" },
    { key: "r2AvgRating", header: "R2 Avg Rating" },
    { key: "r2Recommendations", header: "R2 Recommendations" },
    { key: "finalDecisions", header: "Final Decisions" },
  ]);

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename=final-results-${new Date().toISOString().slice(0, 10)}.csv`,
    },
  });
}
