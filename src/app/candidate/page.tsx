import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Clock, FileText } from "lucide-react";
import { requireCandidate } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { STATUSES, type Status } from "@/lib/workflow";
import { formatDateTime } from "@/lib/utils";

export default async function CandidateDashboard() {
  const user = await requireCandidate();
  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: user.id },
    include: {
      testAssignment: {
        include: {
          questionSet: { include: { questions: true } },
        },
      },
      round1Result: true,
      statusHistory: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  if (!profile) redirect("/apply");

  const status = profile.status as Status;
  const assignment = profile.testAssignment;
  const result = profile.round1Result;

  const canTakeTest =
    !!assignment && !assignment.submittedAt && status === STATUSES.ROUND_1_ASSIGNED;

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Welcome, ${user.fullName.split(" ")[0]}`}
        description="Track your application progress here."
        action={<StatusBadge status={profile.status} />}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="card-header">
            <p className="text-sm font-semibold text-slate-900">Your application</p>
          </div>
          <div className="card-body space-y-4 text-sm">
            <Row label="Submitted" value={formatDateTime(profile.appliedAt)} />
            <Row label="College" value={profile.college} />
            <Row label="Degree" value={`${profile.degree} (${profile.graduationYear})`} />
            <Row
              label="Resume"
              value={
                profile.resumeUrl ? (
                  <Link
                    href={profile.resumeUrl}
                    target="_blank"
                    className="inline-flex items-center gap-1 text-brand-600 hover:underline"
                  >
                    <FileText className="h-4 w-4" />
                    {profile.resumeFileName ?? "View resume"}
                  </Link>
                ) : (
                  <span className="text-slate-500">Not uploaded</span>
                )
              }
            />
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <p className="text-sm font-semibold text-slate-900">Round 1 status</p>
          </div>
          <div className="card-body">
            {!assignment ? (
              <EmptyState
                title="No test assigned yet"
                description="An admin will assign you a Round 1 test soon. Check back later."
                icon={<Clock className="h-6 w-6" />}
              />
            ) : assignment.submittedAt ? (
              <Round1Summary
                submittedAt={assignment.submittedAt}
                status={status}
                result={result}
              />
            ) : (
              <div className="space-y-3 text-sm">
                <p className="text-slate-600">
                  You&apos;ve been assigned <strong>{assignment.questionSet.name}</strong>.
                  The test has {assignment.questionSet.questions.length} questions and a{" "}
                  {assignment.questionSet.durationMin}-minute timer once started.
                </p>
                {canTakeTest ? (
                  <Link href={`/candidate/test`} className="btn-primary w-full">
                    Start the test
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <p className="text-slate-500">
                    Your test will be available once your status moves to{" "}
                    <em>Round 1 Assigned</em>.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <p className="text-sm font-semibold text-slate-900">Status timeline</p>
        </div>
        <div className="card-body">
          {profile.statusHistory.length === 0 ? (
            <EmptyState title="No history yet" description="Updates will appear here." />
          ) : (
            <ul className="space-y-3">
              {profile.statusHistory.map((h) => (
                <li
                  key={h.id}
                  className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3 last:border-none last:pb-0"
                >
                  <div>
                    <StatusBadge status={h.toStatus} />
                    {h.note && (
                      <p className="mt-1 text-sm text-slate-600">{h.note}</p>
                    )}
                  </div>
                  <span className="text-xs text-slate-500">
                    {formatDateTime(h.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3 last:border-none last:pb-0">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-medium text-slate-800">{value}</span>
    </div>
  );
}

function Round1Summary({
  submittedAt,
  status,
  result,
}: {
  submittedAt: Date;
  status: Status;
  result: { scoredMarks: number; totalMarks: number; percentage: number; passed: boolean; shortlisted: boolean } | null;
}) {
  return (
    <div className="space-y-3 text-sm">
      <p className="text-slate-600">
        Submitted on <strong>{formatDateTime(submittedAt)}</strong>
      </p>
      {result ? (
        <>
          <div className="rounded-md bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Your score</p>
            <p className="text-lg font-semibold text-slate-900">
              {result.scoredMarks} / {result.totalMarks}{" "}
              <span className="text-sm font-normal text-slate-500">
                ({result.percentage}%)
              </span>
            </p>
          </div>
          {status === STATUSES.ROUND_1_SHORTLISTED || result.shortlisted ? (
            <p className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-emerald-700">
              You&apos;ve been shortlisted for Round 2. We&apos;ll be in touch soon.
            </p>
          ) : null}
        </>
      ) : (
        <p className="text-slate-500">Your result will appear here once published.</p>
      )}
    </div>
  );
}
