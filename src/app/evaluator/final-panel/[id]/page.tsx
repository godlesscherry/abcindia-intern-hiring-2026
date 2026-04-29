import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireEvaluator } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { FinalPanelForm } from "./FinalPanelForm";
import { ROLES, ROUND_TYPES } from "@/lib/workflow";

export default async function FinalPanelEvalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireEvaluator();
  const { id } = await params;
  const candidate = await prisma.candidateProfile.findUnique({
    where: { id },
    include: {
      user: true,
      round1Result: true,
      evaluatorAssignments: { where: { round: ROUND_TYPES.FINAL_PANEL } },
      finalEvaluations: { where: { evaluatorId: user.id } },
      round2Evaluations: { include: { evaluator: true } },
    },
  });
  if (!candidate) notFound();

  const isAdmin = user.role === ROLES.ADMIN;
  const isAssigned = candidate.evaluatorAssignments.some(
    (a) => a.evaluatorId === user.id
  );
  if (!isAssigned && !isAdmin) {
    redirect("/forbidden");
  }

  const existing = candidate.finalEvaluations[0] ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Final panel: ${candidate.user.fullName}`}
        description={candidate.user.email}
        action={<StatusBadge status={candidate.status} />}
      />
      <div className="card card-body space-y-2 text-sm">
        <p className="text-slate-600">
          <strong>{candidate.college}</strong> — {candidate.degree} (
          {candidate.graduationYear})
        </p>
        {candidate.round1Result && (
          <p className="text-slate-600">
            Round 1: <strong>{candidate.round1Result.percentage}%</strong> (rank{" "}
            {candidate.round1Result.rank ?? "—"})
          </p>
        )}
        {candidate.round2Evaluations.length > 0 && (
          <div className="rounded-md bg-slate-50 p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Round 2 recommendations
            </p>
            <ul className="mt-1 space-y-1 text-sm">
              {candidate.round2Evaluations.map((e) => (
                <li key={e.id}>
                  <strong>{e.evaluator.fullName}</strong> ({e.evaluatorRole}):{" "}
                  {e.recommendation.replace("_", " ")}
                </li>
              ))}
            </ul>
          </div>
        )}
        <Link
          href={`/admin/candidates/${candidate.id}`}
          className="text-xs font-medium text-brand-600 hover:underline"
        >
          View full profile →
        </Link>
      </div>
      <FinalPanelForm candidateId={candidate.id} initial={existing} />
    </div>
  );
}
