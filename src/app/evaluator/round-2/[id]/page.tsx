import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireEvaluator } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { Round2Form } from "./Round2Form";
import { ROLES, ROUND_TYPES } from "@/lib/workflow";
import Link from "next/link";

export default async function Round2EvaluationPage({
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
      evaluatorAssignments: { where: { round: ROUND_TYPES.ROUND_2 } },
      round2Evaluations: { where: { evaluatorId: user.id } },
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

  const existing = candidate.round2Evaluations[0] ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Round 2: ${candidate.user.fullName}`}
        description={candidate.user.email}
        action={<StatusBadge status={candidate.status} />}
      />
      <div className="card card-body space-y-2 text-sm">
        <p className="text-slate-600">
          <strong>{candidate.college}</strong> — {candidate.degree}{" "}
          ({candidate.graduationYear})
        </p>
        {candidate.round1Result && (
          <p className="text-slate-600">
            Round 1: <strong>{candidate.round1Result.percentage}%</strong> (rank{" "}
            {candidate.round1Result.rank ?? "—"})
          </p>
        )}
        <Link
          href={`/admin/candidates/${candidate.id}`}
          className="text-xs font-medium text-brand-600 hover:underline"
        >
          View full profile →
        </Link>
      </div>
      <Round2Form
        candidateId={candidate.id}
        evaluatorRole={user.evaluatorRole ?? "TECHNICAL"}
        initial={existing}
      />
    </div>
  );
}
