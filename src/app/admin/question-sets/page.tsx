import Link from "next/link";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { CreateQuestionSetForm } from "./CreateQuestionSetForm";

export default async function QuestionSetsPage() {
  const sets = await prisma.questionSet.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { questions: true, assignments: true } },
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Question sets"
        description="Manage Round 1 MCQ question sets and answer keys."
      />
      <div className="card card-body">
        <CreateQuestionSetForm />
      </div>

      {sets.length === 0 ? (
        <EmptyState
          title="No question sets yet"
          description="Create your first set above."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sets.map((s) => (
            <Link
              key={s.id}
              href={`/admin/question-sets/${s.id}`}
              className="card card-body block transition hover:border-brand-300 hover:shadow"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-slate-900">{s.name}</p>
                  {s.description && (
                    <p className="mt-1 text-xs text-slate-500">
                      {s.description}
                    </p>
                  )}
                </div>
                {!s.isActive && (
                  <span className="badge border-slate-200 bg-slate-100 text-slate-600">
                    Inactive
                  </span>
                )}
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs text-slate-500">
                <div>
                  <p className="text-base font-semibold text-slate-900">
                    {s._count.questions}
                  </p>
                  <p>Questions</p>
                </div>
                <div>
                  <p className="text-base font-semibold text-slate-900">
                    {s.durationMin}
                  </p>
                  <p>Minutes</p>
                </div>
                <div>
                  <p className="text-base font-semibold text-slate-900">
                    {s._count.assignments}
                  </p>
                  <p>Assigned</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
