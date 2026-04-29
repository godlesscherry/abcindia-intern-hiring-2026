import {
  Users,
  ClipboardCheck,
  Trophy,
  Briefcase,
  CheckCircle2,
  XCircle,
  PauseCircle,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { STATUSES, STATUS_LABELS, type Status } from "@/lib/workflow";
import { formatDate } from "@/lib/utils";
import Link from "next/link";

export default async function AdminDashboard() {
  const [
    total,
    statusCounts,
    topCandidates,
  ] = await Promise.all([
    prisma.candidateProfile.count(),
    prisma.candidateProfile.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.round1Result.findMany({
      orderBy: [{ percentage: "desc" }, { scoredMarks: "desc" }],
      take: 10,
      include: {
        candidate: { include: { user: true } },
      },
    }),
  ]);

  const counts = Object.fromEntries(
    statusCounts.map((s) => [s.status, s._count._all])
  ) as Partial<Record<Status, number>>;

  const round1Completed =
    (counts[STATUSES.ROUND_1_COMPLETED] ?? 0) +
    (counts[STATUSES.ROUND_1_SHORTLISTED] ?? 0) +
    (counts[STATUSES.ROUND_2_SCHEDULED] ?? 0) +
    (counts[STATUSES.ROUND_2_COMPLETED] ?? 0) +
    (counts[STATUSES.FINAL_PANEL_SCHEDULED] ?? 0) +
    (counts[STATUSES.FINAL_PANEL_COMPLETED] ?? 0) +
    (counts[STATUSES.SELECTED] ?? 0);

  const round1Shortlisted =
    (counts[STATUSES.ROUND_1_SHORTLISTED] ?? 0) +
    (counts[STATUSES.ROUND_2_SCHEDULED] ?? 0) +
    (counts[STATUSES.ROUND_2_COMPLETED] ?? 0) +
    (counts[STATUSES.FINAL_PANEL_SCHEDULED] ?? 0) +
    (counts[STATUSES.FINAL_PANEL_COMPLETED] ?? 0) +
    (counts[STATUSES.SELECTED] ?? 0);

  const round2Completed =
    (counts[STATUSES.ROUND_2_COMPLETED] ?? 0) +
    (counts[STATUSES.FINAL_PANEL_SCHEDULED] ?? 0) +
    (counts[STATUSES.FINAL_PANEL_COMPLETED] ?? 0) +
    (counts[STATUSES.SELECTED] ?? 0);

  const finalCompleted =
    (counts[STATUSES.FINAL_PANEL_COMPLETED] ?? 0) +
    (counts[STATUSES.SELECTED] ?? 0);

  const selected = counts[STATUSES.SELECTED] ?? 0;
  const rejected = counts[STATUSES.REJECTED] ?? 0;
  const onHold = counts[STATUSES.ON_HOLD] ?? 0;

  const funnel: { label: string; value: number }[] = [
    { label: "Applied", value: total },
    { label: "Round 1 Completed", value: round1Completed },
    { label: "Round 1 Shortlisted", value: round1Shortlisted },
    { label: "Round 2 Completed", value: round2Completed },
    { label: "Final Panel Completed", value: finalCompleted },
    { label: "Selected", value: selected },
  ];
  const funnelMax = Math.max(...funnel.map((f) => f.value), 1);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Admin dashboard"
        description="Hiring funnel and Round 1 leaderboard."
        action={
          <Link href="/admin/candidates" className="btn-secondary">
            View all candidates
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total applicants" value={total} icon={Users} />
        <StatCard
          label="Round 1 completed"
          value={round1Completed}
          icon={ClipboardCheck}
          tone="blue"
        />
        <StatCard
          label="Round 1 shortlisted"
          value={round1Shortlisted}
          icon={Trophy}
          tone="violet"
        />
        <StatCard
          label="Round 2 completed"
          value={round2Completed}
          icon={Briefcase}
          tone="amber"
        />
        <StatCard
          label="Final panel completed"
          value={finalCompleted}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard label="Selected" value={selected} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Rejected" value={rejected} icon={XCircle} tone="rose" />
        <StatCard label="On hold" value={onHold} icon={PauseCircle} tone="amber" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <div className="card-header">
            <p className="text-sm font-semibold text-slate-900">Hiring funnel</p>
          </div>
          <div className="card-body space-y-3">
            {funnel.map((f) => (
              <div key={f.label}>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">{f.label}</span>
                  <span className="font-medium text-slate-900">{f.value}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-brand-500 transition-all"
                    style={{ width: `${(f.value / funnelMax) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <p className="text-sm font-semibold text-slate-900">By current status</p>
          </div>
          <div className="card-body">
            {statusCounts.length === 0 ? (
              <p className="text-sm text-slate-500">No data yet.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {statusCounts
                  .sort((a, b) => b._count._all - a._count._all)
                  .map((s) => (
                    <li
                      key={s.status}
                      className="flex items-center justify-between"
                    >
                      <StatusBadge status={s.status} />
                      <span className="font-medium text-slate-900">
                        {s._count._all}
                      </span>
                      <span className="sr-only">
                        {STATUS_LABELS[s.status as Status] ?? s.status}
                      </span>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <p className="text-sm font-semibold text-slate-900">
            Top 10 — Round 1 leaderboard
          </p>
          <Link
            href="/admin/rankings"
            className="text-sm font-medium text-brand-600 hover:underline"
          >
            View full rankings →
          </Link>
        </div>
        <div className="card-body p-0">
          {topCandidates.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">
              Once candidates submit Round 1, they&apos;ll appear here.
            </p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Candidate</th>
                  <th>Score</th>
                  <th>%</th>
                  <th>Status</th>
                  <th>Submitted</th>
                </tr>
              </thead>
              <tbody>
                {topCandidates.map((r) => (
                  <tr key={r.id}>
                    <td className="font-semibold">{r.rank ?? "—"}</td>
                    <td>
                      <Link
                        href={`/admin/candidates/${r.candidateId}`}
                        className="font-medium text-slate-900 hover:underline"
                      >
                        {r.candidate.user.fullName}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {r.candidate.user.email}
                      </p>
                    </td>
                    <td>
                      {r.scoredMarks}/{r.totalMarks}
                    </td>
                    <td>{r.percentage}%</td>
                    <td>
                      <StatusBadge status={r.candidate.status} />
                    </td>
                    <td className="text-slate-500">{formatDate(r.computedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
