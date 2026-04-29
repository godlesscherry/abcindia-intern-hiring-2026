import Link from "next/link";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { StatusBadge } from "@/components/StatusBadge";
import { ShortlistControls } from "./ShortlistControls";
import { RankingTable } from "./RankingTable";

export default async function RankingsPage() {
  const [results, config] = await Promise.all([
    prisma.round1Result.findMany({
      orderBy: [{ percentage: "desc" }, { scoredMarks: "desc" }],
      include: {
        candidate: {
          include: { user: true, testAssignment: { include: { questionSet: true } } },
        },
      },
    }),
    prisma.appConfig.findUnique({ where: { id: "singleton" } }),
  ]);

  const cutoffPct = config?.round1CutoffPct ?? 60;
  const topN = config?.shortlistTopN ?? 15;

  const rows = results.map((r) => ({
    id: r.id,
    candidateId: r.candidateId,
    rank: r.rank ?? 0,
    name: r.candidate.user.fullName,
    email: r.candidate.user.email,
    college: r.candidate.college,
    questionSet: r.candidate.testAssignment?.questionSet.name ?? "—",
    scoredMarks: r.scoredMarks,
    totalMarks: r.totalMarks,
    percentage: r.percentage,
    passed: r.passed,
    shortlisted: r.shortlisted,
    status: r.candidate.status,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Round 1 rankings"
        description={`${rows.length} candidate${rows.length === 1 ? "" : "s"} have submitted Round 1.`}
        action={
          <Link
            href="/api/admin/export/rankings"
            className="btn-secondary"
            prefetch={false}
          >
            Export CSV
          </Link>
        }
      />

      <ShortlistControls cutoffPct={cutoffPct} topN={topN} />

      {rows.length === 0 ? (
        <EmptyState
          title="No Round 1 submissions yet"
          description="Submissions will appear here once candidates complete Round 1."
        />
      ) : (
        <RankingTable rows={rows} />
      )}

      <div className="card">
        <div className="card-header">
          <p className="text-sm font-semibold text-slate-900">Legend</p>
        </div>
        <div className="card-body flex flex-wrap gap-2 text-xs">
          <StatusBadge status="ROUND_1_COMPLETED" />
          <StatusBadge status="ROUND_1_SHORTLISTED" />
          <StatusBadge status="REJECTED" />
        </div>
      </div>
    </div>
  );
}
