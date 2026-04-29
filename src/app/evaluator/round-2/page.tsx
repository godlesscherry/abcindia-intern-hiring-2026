import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireEvaluator } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { StatusBadge } from "@/components/StatusBadge";
import { ROUND_TYPES } from "@/lib/workflow";

export default async function EvaluatorRound2Page() {
  const user = await requireEvaluator();
  const assignments = await prisma.evaluatorAssignment.findMany({
    where: { evaluatorId: user.id, round: ROUND_TYPES.ROUND_2 },
    include: {
      candidate: {
        include: {
          user: true,
          round1Result: true,
          round2Evaluations: { where: { evaluatorId: user.id } },
        },
      },
    },
    orderBy: { assignedAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Round 2 evaluations"
        description="Submit your rubric for each assigned candidate."
      />
      {assignments.length === 0 ? (
        <EmptyState title="No Round 2 candidates assigned to you yet." />
      ) : (
        <div className="card overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>R1 %</th>
                <th>Status</th>
                <th>Your evaluation</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {assignments.map((a) => {
                const done = a.candidate.round2Evaluations[0];
                return (
                  <tr key={a.id}>
                    <td>
                      <p className="font-medium text-slate-900">
                        {a.candidate.user.fullName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {a.candidate.user.email}
                      </p>
                    </td>
                    <td>{a.candidate.round1Result?.percentage ?? "—"}%</td>
                    <td>
                      <StatusBadge status={a.candidate.status} />
                    </td>
                    <td>
                      {done ? (
                        <span className="badge border-emerald-200 bg-emerald-50 text-emerald-700">
                          {done.recommendation.replace("_", " ")}
                        </span>
                      ) : (
                        <span className="text-slate-400">Pending</span>
                      )}
                    </td>
                    <td>
                      <Link
                        href={`/evaluator/round-2/${a.candidate.id}`}
                        className="btn-secondary"
                      >
                        {done ? "Review" : "Evaluate"}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
