import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireEvaluator } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { StatusBadge } from "@/components/StatusBadge";
import { ROUND_TYPES } from "@/lib/workflow";

export default async function EvaluatorFinalPanelPage() {
  const user = await requireEvaluator();
  const assignments = await prisma.evaluatorAssignment.findMany({
    where: { evaluatorId: user.id, round: ROUND_TYPES.FINAL_PANEL },
    include: {
      candidate: {
        include: {
          user: true,
          finalEvaluations: { where: { evaluatorId: user.id } },
          round1Result: true,
        },
      },
    },
    orderBy: { assignedAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Final panel evaluations"
        description="30-minute panel with final hiring decision."
      />
      {assignments.length === 0 ? (
        <EmptyState title="No final panel candidates assigned to you yet." />
      ) : (
        <div className="card overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>R1 %</th>
                <th>Status</th>
                <th>Your decision</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {assignments.map((a) => {
                const done = a.candidate.finalEvaluations[0];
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
                        <span className="badge border-amber-200 bg-amber-50 text-amber-700">
                          {done.finalDecision}
                        </span>
                      ) : (
                        <span className="text-slate-400">Pending</span>
                      )}
                    </td>
                    <td>
                      <Link
                        href={`/evaluator/final-panel/${a.candidate.id}`}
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
