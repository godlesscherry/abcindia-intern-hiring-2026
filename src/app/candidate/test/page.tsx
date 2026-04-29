import { redirect } from "next/navigation";
import { requireCandidate } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { STATUSES } from "@/lib/workflow";
import { TestRunner } from "./TestRunner";

export default async function CandidateTestPage() {
  const user = await requireCandidate();
  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: user.id },
    include: {
      testAssignment: {
        include: {
          questionSet: {
            include: {
              questions: {
                orderBy: { order: "asc" },
                include: {
                  options: { orderBy: { order: "asc" } },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!profile) redirect("/apply");
  const assignment = profile.testAssignment;
  if (!assignment) redirect("/candidate");
  if (assignment.submittedAt) redirect("/candidate");
  if (profile.status !== STATUSES.ROUND_1_ASSIGNED) redirect("/candidate");

  // Strip correct-answer information before sending to client.
  const safeQuestions = assignment.questionSet.questions.map((q) => ({
    id: q.id,
    text: q.text,
    category: q.category,
    marks: q.marks,
    options: q.options.map((o) => ({ id: o.id, text: o.text })),
  }));

  return (
    <TestRunner
      assignmentId={assignment.id}
      durationMin={assignment.questionSet.durationMin}
      questionSetName={assignment.questionSet.name}
      questions={safeQuestions}
      startedAtIso={assignment.startedAt?.toISOString() ?? null}
    />
  );
}
