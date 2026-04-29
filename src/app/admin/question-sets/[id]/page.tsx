import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { QUESTION_CATEGORY_LABELS, type QuestionCategory } from "@/lib/workflow";
import { QuestionEditor } from "./QuestionEditor";
import { EmptyState } from "@/components/EmptyState";

export default async function QuestionSetDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const set = await prisma.questionSet.findUnique({
    where: { id },
    include: {
      questions: {
        orderBy: { order: "asc" },
        include: { options: { orderBy: { order: "asc" } } },
      },
    },
  });
  if (!set) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        title={set.name}
        description={set.description || "Round 1 question set"}
      />

      <QuestionEditor questionSetId={set.id} />

      {set.questions.length === 0 ? (
        <EmptyState
          title="No questions yet"
          description="Add your first question above."
        />
      ) : (
        <div className="space-y-3">
          {set.questions.map((q, idx) => (
            <div key={q.id} className="card card-body">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Q{idx + 1} ·{" "}
                    {QUESTION_CATEGORY_LABELS[q.category as QuestionCategory] ??
                      q.category}{" "}
                    · {q.difficulty} · {q.marks} mark{q.marks > 1 ? "s" : ""}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-slate-900">
                    {q.text}
                  </p>
                </div>
                <DeleteButton id={q.id} />
              </div>
              <ul className="mt-3 space-y-1 text-sm">
                {q.options.map((o) => (
                  <li
                    key={o.id}
                    className={`rounded-md border px-3 py-1.5 ${
                      o.isCorrect
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    {o.text}
                    {o.isCorrect && (
                      <span className="ml-2 text-xs font-medium uppercase">
                        correct
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              {q.explanation && (
                <p className="mt-2 text-xs text-slate-500">
                  <strong>Explanation:</strong> {q.explanation}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DeleteButton({ id }: { id: string }) {
  return (
    <form action={`/api/admin/questions/${id}/delete`} method="post">
      <button
        type="submit"
        className="btn-ghost text-xs text-rose-600 hover:bg-rose-50"
      >
        Delete
      </button>
    </form>
  );
}
