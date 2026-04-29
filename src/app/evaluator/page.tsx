import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireEvaluator } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { StatusBadge } from "@/components/StatusBadge";
import { CheckCircle2, ClipboardList, Hourglass } from "lucide-react";
import { ROUND_TYPES } from "@/lib/workflow";

export default async function EvaluatorDashboard() {
  const user = await requireEvaluator();
  const [assignments, round2Done, finalDone] = await Promise.all([
    prisma.evaluatorAssignment.findMany({
      where: { evaluatorId: user.id },
      include: {
        candidate: {
          include: {
            user: true,
            round1Result: true,
            round2Evaluations: { where: { evaluatorId: user.id } },
            finalEvaluations: { where: { evaluatorId: user.id } },
          },
        },
      },
      orderBy: { assignedAt: "desc" },
    }),
    prisma.evaluationRound2.count({ where: { evaluatorId: user.id } }),
    prisma.finalPanelEvaluation.count({ where: { evaluatorId: user.id } }),
  ]);

  const pendingRound2 = assignments.filter(
    (a) => a.round === ROUND_TYPES.ROUND_2 && a.candidate.round2Evaluations.length === 0
  );
  const pendingFinal = assignments.filter(
    (a) =>
      a.round === ROUND_TYPES.FINAL_PANEL &&
      a.candidate.finalEvaluations.length === 0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user.fullName.split(" ")[0]}`}
        description="Your assigned candidates and pending evaluations."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Assigned candidates"
          value={assignments.length}
          icon={ClipboardList}
        />
        <StatCard
          label="Pending evaluations"
          value={pendingRound2.length + pendingFinal.length}
          icon={Hourglass}
          tone="amber"
        />
        <StatCard
          label="Completed"
          value={round2Done + finalDone}
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      <div className="card">
        <div className="card-header">
          <p className="text-sm font-semibold text-slate-900">
            Round 2 — pending
          </p>
        </div>
        <div className="card-body p-0">
          {pendingRound2.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              Nothing pending. Nice work.
            </p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>R1 %</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {pendingRound2.map((a) => (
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
                      <Link
                        href={`/evaluator/round-2/${a.candidate.id}`}
                        className="btn-primary"
                      >
                        Evaluate
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <p className="text-sm font-semibold text-slate-900">
            Final panel — pending
          </p>
        </div>
        <div className="card-body p-0">
          {pendingFinal.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">No pending panels.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {pendingFinal.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <p className="font-medium text-slate-900">
                        {a.candidate.user.fullName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {a.candidate.user.email}
                      </p>
                    </td>
                    <td>
                      <StatusBadge status={a.candidate.status} />
                    </td>
                    <td>
                      <Link
                        href={`/evaluator/final-panel/${a.candidate.id}`}
                        className="btn-primary"
                      >
                        Evaluate
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {assignments.length === 0 && (
        <EmptyState
          title="No assignments yet"
          description="An admin will assign candidates to you once they're ready for evaluation."
        />
      )}
    </div>
  );
}
