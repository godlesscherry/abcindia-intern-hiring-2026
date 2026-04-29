import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import {
  EVALUATOR_ROLES,
  ROUND_TYPES,
  STATUSES,
  STATUS_LABELS,
  nextAllowed,
  type Status,
} from "@/lib/workflow";
import { formatDateTime, parseSkills } from "@/lib/utils";
import { CandidateActions } from "./CandidateActions";

export default async function CandidateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [candidate, questionSets, evaluators] = await Promise.all([
    prisma.candidateProfile.findUnique({
      where: { id },
      include: {
        user: true,
        testAssignment: {
          include: {
            questionSet: true,
            answers: { include: { question: true, selectedOption: true } },
          },
        },
        round1Result: true,
        round2Evaluations: { include: { evaluator: true } },
        finalEvaluations: { include: { evaluator: true } },
        statusHistory: {
          orderBy: { createdAt: "desc" },
          include: { changedBy: true },
        },
        evaluatorAssignments: { include: { evaluator: true } },
      },
    }),
    prisma.questionSet.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: { role: "EVALUATOR" },
      orderBy: { fullName: "asc" },
    }),
  ]);

  if (!candidate) notFound();

  const status = candidate.status as Status;
  const skills = parseSkills(candidate.skills);
  const round2Assigned = candidate.evaluatorAssignments.filter(
    (a) => a.round === ROUND_TYPES.ROUND_2
  );
  const finalAssigned = candidate.evaluatorAssignments.filter(
    (a) => a.round === ROUND_TYPES.FINAL_PANEL
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={candidate.user.fullName}
        description={candidate.user.email}
        action={<StatusBadge status={candidate.status} className="text-sm" />}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="card-header">
            <p className="text-sm font-semibold text-slate-900">Application details</p>
          </div>
          <div className="card-body grid gap-4 sm:grid-cols-2">
            <Field label="Phone" value={candidate.phone} />
            <Field label="Graduation" value={String(candidate.graduationYear)} />
            <Field label="College" value={candidate.college} />
            <Field label="Degree" value={candidate.degree} />
            <Field
              label="GitHub"
              value={
                candidate.githubUrl ? (
                  <Link href={candidate.githubUrl} target="_blank" className="text-brand-600 hover:underline">
                    {candidate.githubUrl}
                  </Link>
                ) : (
                  "—"
                )
              }
            />
            <Field
              label="LinkedIn"
              value={
                candidate.linkedinUrl ? (
                  <Link href={candidate.linkedinUrl} target="_blank" className="text-brand-600 hover:underline">
                    {candidate.linkedinUrl}
                  </Link>
                ) : (
                  "—"
                )
              }
            />
            <Field
              label="Portfolio"
              value={
                candidate.portfolioUrl ? (
                  <Link href={candidate.portfolioUrl} target="_blank" className="text-brand-600 hover:underline">
                    {candidate.portfolioUrl}
                  </Link>
                ) : (
                  "—"
                )
              }
            />
            <Field
              label="Resume"
              value={
                candidate.resumeUrl ? (
                  <Link href={candidate.resumeUrl} target="_blank" className="text-brand-600 hover:underline">
                    {candidate.resumeFileName ?? "View resume"}
                  </Link>
                ) : (
                  "—"
                )
              }
            />
            <div className="sm:col-span-2">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Skills
              </p>
              <div className="mt-1 flex flex-wrap gap-1">
                {skills.length === 0 ? (
                  <span className="text-sm text-slate-500">—</span>
                ) : (
                  skills.map((s) => (
                    <span
                      key={s}
                      className="badge border-slate-200 bg-slate-50 text-slate-700"
                    >
                      {s}
                    </span>
                  ))
                )}
              </div>
            </div>
            <Block label="Projects" value={candidate.projects} />
            <Block
              label="Prior experience"
              value={candidate.priorExperience || "—"}
            />
            <Block
              label="Why this internship?"
              value={candidate.whyInternship}
            />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <p className="text-sm font-semibold text-slate-900">Actions</p>
          </div>
          <div className="card-body space-y-4">
            <CandidateActions
              candidateId={candidate.id}
              currentStatus={candidate.status}
              allowedStatuses={nextAllowed(status).map((s) => ({
                value: s,
                label: STATUS_LABELS[s],
              }))}
              questionSets={questionSets.map((s) => ({
                value: s.id,
                label: s.name,
              }))}
              currentAssignmentId={candidate.testAssignment?.id ?? null}
              currentSetId={candidate.testAssignment?.questionSetId ?? null}
              evaluators={evaluators.map((e) => ({
                id: e.id,
                fullName: e.fullName,
                evaluatorRole: e.evaluatorRole ?? EVALUATOR_ROLES.TECHNICAL,
              }))}
              round2AssignedIds={round2Assigned.map((a) => a.evaluatorId)}
              finalAssignedIds={finalAssigned.map((a) => a.evaluatorId)}
            />
          </div>
        </div>
      </div>

      {candidate.round1Result && (
        <div className="card">
          <div className="card-header">
            <p className="text-sm font-semibold text-slate-900">
              Round 1 result
            </p>
            <span className="text-sm text-slate-500">
              Submitted {formatDateTime(candidate.testAssignment?.submittedAt)}
            </span>
          </div>
          <div className="card-body grid gap-4 sm:grid-cols-3">
            <Stat label="Score" value={`${candidate.round1Result.scoredMarks}/${candidate.round1Result.totalMarks}`} />
            <Stat label="Percentage" value={`${candidate.round1Result.percentage}%`} />
            <Stat label="Rank" value={candidate.round1Result.rank ?? "—"} />
            <Stat label="Pass" value={candidate.round1Result.passed ? "Yes" : "No"} />
            <Stat label="Shortlisted" value={candidate.round1Result.shortlisted ? "Yes" : "No"} />
            <div className="sm:col-span-3">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Category breakdown
              </p>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {(JSON.parse(candidate.round1Result.categoryBreakdown) as { category: string; scored: number; total: number }[]).map(
                  (c) => (
                    <li
                      key={c.category}
                      className="flex items-center justify-between rounded-md bg-slate-50 px-3 py-2 text-sm"
                    >
                      <span className="text-slate-600">{c.category}</span>
                      <span className="font-medium text-slate-900">
                        {c.scored}/{c.total}
                      </span>
                    </li>
                  )
                )}
              </ul>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <div className="card-header">
            <p className="text-sm font-semibold text-slate-900">
              Round 2 evaluations
            </p>
          </div>
          <div className="card-body">
            {candidate.round2Evaluations.length === 0 ? (
              <EmptyState title="No Round 2 evaluations yet" />
            ) : (
              <ul className="space-y-3">
                {candidate.round2Evaluations.map((e) => (
                  <li key={e.id} className="rounded-md border border-slate-100 p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-slate-900">
                        {e.evaluator.fullName}{" "}
                        <span className="ml-1 text-xs text-slate-500">
                          ({e.evaluatorRole})
                        </span>
                      </p>
                      <span className="badge border-violet-200 bg-violet-50 text-violet-700">
                        {e.recommendation.replace("_", " ")}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatDateTime(e.createdAt)}
                    </p>
                    {e.notes && (
                      <p className="mt-2 text-slate-700">{e.notes}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <p className="text-sm font-semibold text-slate-900">
              Final panel evaluations
            </p>
          </div>
          <div className="card-body">
            {candidate.finalEvaluations.length === 0 ? (
              <EmptyState title="No final panel evaluations yet" />
            ) : (
              <ul className="space-y-3">
                {candidate.finalEvaluations.map((e) => (
                  <li key={e.id} className="rounded-md border border-slate-100 p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-slate-900">
                        {e.evaluator.fullName}
                      </p>
                      <span className="badge border-amber-200 bg-amber-50 text-amber-700">
                        {e.finalDecision}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatDateTime(e.createdAt)}
                    </p>
                    {e.notes && (
                      <p className="mt-2 text-slate-700">{e.notes}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <p className="text-sm font-semibold text-slate-900">Status history</p>
        </div>
        <div className="card-body">
          {candidate.statusHistory.length === 0 ? (
            <EmptyState title="No history yet" />
          ) : (
            <ul className="space-y-3">
              {candidate.statusHistory.map((h) => (
                <li
                  key={h.id}
                  className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 last:border-none last:pb-0"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      {h.fromStatus && (
                        <>
                          <StatusBadge status={h.fromStatus} />
                          <span className="text-slate-400">→</span>
                        </>
                      )}
                      <StatusBadge status={h.toStatus} />
                    </div>
                    {h.note && (
                      <p className="mt-1 text-sm text-slate-600">{h.note}</p>
                    )}
                    {h.changedBy && (
                      <p className="text-xs text-slate-500">
                        by {h.changedBy.fullName}
                      </p>
                    )}
                  </div>
                  <span className="whitespace-nowrap text-xs text-slate-500">
                    {formatDateTime(h.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {candidate.testAssignment && status !== STATUSES.APPLIED && (
        <div className="card">
          <div className="card-header">
            <p className="text-sm font-semibold text-slate-900">
              Round 1 answer review
            </p>
          </div>
          <div className="card-body">
            {candidate.testAssignment.answers.length === 0 ? (
              <EmptyState title="No answers recorded yet" />
            ) : (
              <ul className="space-y-3 text-sm">
                {candidate.testAssignment.answers.map((a, idx) => (
                  <li
                    key={a.id}
                    className="rounded-md border border-slate-100 p-3"
                  >
                    <p className="text-xs font-medium uppercase text-slate-500">
                      Q{idx + 1} · {a.question.category} · {a.marksAwarded}/
                      {a.question.marks} mark
                      {a.question.marks > 1 ? "s" : ""}
                    </p>
                    <p className="mt-1 text-slate-900">{a.question.text}</p>
                    <p className="mt-2">
                      <span className="text-slate-500">Selected: </span>
                      <span
                        className={
                          a.isCorrect
                            ? "font-medium text-emerald-700"
                            : "font-medium text-rose-700"
                        }
                      >
                        {a.selectedOption?.text ?? "(no answer)"}{" "}
                        {a.isCorrect ? "✓" : "✗"}
                      </span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-1 text-sm text-slate-900">{value}</p>
    </div>
  );
}

function Block({ label, value }: { label: string; value: string }) {
  return (
    <div className="sm:col-span-2">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{value}</p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-md bg-slate-50 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-lg font-semibold text-slate-900">{value}</p>
    </div>
  );
}
