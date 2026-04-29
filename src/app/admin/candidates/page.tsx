import Link from "next/link";
import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { STATUSES, STATUS_LABELS, type Status } from "@/lib/workflow";
import { formatDate } from "@/lib/utils";
import { CandidateFilters } from "./CandidateFilters";

interface SearchParams {
  q?: string;
  status?: string;
  shortlisted?: string;
}

export default async function AdminCandidatesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const status = sp.status ?? "";
  const shortlisted = sp.shortlisted === "1";

  const where: Prisma.CandidateProfileWhereInput = {};
  if (status) where.status = status;
  if (q) {
    where.OR = [
      { user: { fullName: { contains: q } } },
      { user: { email: { contains: q } } },
      { college: { contains: q } },
      { skills: { contains: q } },
    ];
  }
  if (shortlisted) {
    where.round1Result = { is: { shortlisted: true } };
  }

  const candidates = await prisma.candidateProfile.findMany({
    where,
    include: {
      user: true,
      round1Result: true,
      testAssignment: { include: { questionSet: true } },
    },
    orderBy: { appliedAt: "desc" },
    take: 200,
  });

  const allStatuses = Object.values(STATUSES);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Candidates"
        description={`${candidates.length} candidate${
          candidates.length === 1 ? "" : "s"
        } shown.`}
        action={
          <Link
            href="/api/admin/export/candidates"
            className="btn-secondary"
            prefetch={false}
          >
            Export CSV
          </Link>
        }
      />

      <CandidateFilters
        initialQ={q}
        initialStatus={status}
        initialShortlisted={shortlisted}
        statusOptions={allStatuses.map((s) => ({
          value: s,
          label: STATUS_LABELS[s as Status],
        }))}
      />

      {candidates.length === 0 ? (
        <EmptyState
          title="No candidates match"
          description="Try clearing filters or asking candidates to apply."
        />
      ) : (
        <div className="card overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>College</th>
                <th>Status</th>
                <th>Round 1</th>
                <th>Test set</th>
                <th>Applied</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {candidates.map((c) => (
                <tr key={c.id}>
                  <td>
                    <p className="font-medium text-slate-900">
                      {c.user.fullName}
                    </p>
                    <p className="text-xs text-slate-500">{c.user.email}</p>
                  </td>
                  <td>
                    <p>{c.college}</p>
                    <p className="text-xs text-slate-500">
                      {c.degree} ({c.graduationYear})
                    </p>
                  </td>
                  <td>
                    <StatusBadge status={c.status} />
                  </td>
                  <td>
                    {c.round1Result ? (
                      <span>
                        <strong>{c.round1Result.percentage}%</strong>{" "}
                        <span className="text-xs text-slate-500">
                          ({c.round1Result.scoredMarks}/{c.round1Result.totalMarks})
                        </span>
                        {c.round1Result.shortlisted && (
                          <span className="badge ml-1 border-emerald-200 bg-emerald-50 text-emerald-700">
                            Shortlisted
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td>
                    {c.testAssignment?.questionSet.name ?? (
                      <span className="text-slate-400">Not assigned</span>
                    )}
                  </td>
                  <td className="text-slate-500">{formatDate(c.appliedAt)}</td>
                  <td>
                    <Link
                      href={`/admin/candidates/${c.id}`}
                      className="text-sm font-medium text-brand-600 hover:underline"
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
