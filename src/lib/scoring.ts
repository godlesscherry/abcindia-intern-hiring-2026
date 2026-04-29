import { prisma } from "./db";
import {
  QUESTION_CATEGORIES,
  type QuestionCategory,
} from "./workflow";

export interface CategoryBreakdown {
  category: QuestionCategory;
  scored: number;
  total: number;
}

export interface ScoreResult {
  totalMarks: number;
  scoredMarks: number;
  percentage: number;
  categoryBreakdown: CategoryBreakdown[];
}

/**
 * Server-side authoritative scoring. Looks up correct options from the DB,
 * compares to the candidate's submitted answers, and produces a structured
 * result with per-category breakdown.
 */
export async function computeRound1Score(
  assignmentId: string
): Promise<ScoreResult> {
  const assignment = await prisma.candidateTestAssignment.findUnique({
    where: { id: assignmentId },
    include: {
      questionSet: {
        include: {
          questions: { include: { options: true } },
        },
      },
      answers: true,
    },
  });

  if (!assignment) throw new Error("Assignment not found");

  const correctByQuestion = new Map<string, string>();
  const marksByQuestion = new Map<string, number>();
  const categoryByQuestion = new Map<string, QuestionCategory>();

  for (const q of assignment.questionSet.questions) {
    const correct = q.options.find((o) => o.isCorrect);
    if (correct) correctByQuestion.set(q.id, correct.id);
    marksByQuestion.set(q.id, q.marks);
    categoryByQuestion.set(q.id, q.category as QuestionCategory);
  }

  const totals: Record<QuestionCategory, { scored: number; total: number }> = {
    [QUESTION_CATEGORIES.CSE_FUNDAMENTALS]: { scored: 0, total: 0 },
    [QUESTION_CATEGORIES.AI_ML_BASICS]: { scored: 0, total: 0 },
    [QUESTION_CATEGORIES.DSA]: { scored: 0, total: 0 },
    [QUESTION_CATEGORIES.BAR_RAISER]: { scored: 0, total: 0 },
  };

  for (const q of assignment.questionSet.questions) {
    const cat = categoryByQuestion.get(q.id)!;
    totals[cat].total += q.marks;
  }

  let totalMarks = 0;
  let scoredMarks = 0;
  for (const [, t] of Object.entries(totals)) totalMarks += t.total;

  const updates: Promise<unknown>[] = [];
  for (const ans of assignment.answers) {
    const cat = categoryByQuestion.get(ans.questionId);
    const marks = marksByQuestion.get(ans.questionId) ?? 0;
    const correctOptionId = correctByQuestion.get(ans.questionId);
    const isCorrect =
      ans.selectedOptionId !== null &&
      ans.selectedOptionId === correctOptionId;
    const awarded = isCorrect ? marks : 0;
    if (cat) totals[cat].scored += awarded;
    scoredMarks += awarded;
    updates.push(
      prisma.candidateAnswer.update({
        where: { id: ans.id },
        data: { isCorrect, marksAwarded: awarded },
      })
    );
  }
  await Promise.all(updates);

  const percentage =
    totalMarks > 0 ? Math.round((scoredMarks / totalMarks) * 10000) / 100 : 0;

  const categoryBreakdown: CategoryBreakdown[] = (
    Object.keys(totals) as QuestionCategory[]
  ).map((category) => ({
    category,
    scored: totals[category].scored,
    total: totals[category].total,
  }));

  return { totalMarks, scoredMarks, percentage, categoryBreakdown };
}

/**
 * Recompute global Round 1 ranking ordered by percentage desc, then
 * scoredMarks desc. Persists the rank back to each Round1Result.
 */
export async function recomputeRound1Ranks() {
  const results = await prisma.round1Result.findMany({
    orderBy: [{ percentage: "desc" }, { scoredMarks: "desc" }],
  });
  await prisma.$transaction(
    results.map((r, idx) =>
      prisma.round1Result.update({
        where: { id: r.id },
        data: { rank: idx + 1 },
      })
    )
  );
}

export function averageRound2Score(rubric: {
  dsaRating: number;
  designThinkingRating: number;
  resumeRating: number;
  communicationRating: number;
  ownershipRating: number;
  collaborationRating: number;
  learningMindsetRating: number;
  teamFitRating: number;
}) {
  const total =
    rubric.dsaRating +
    rubric.designThinkingRating +
    rubric.resumeRating +
    rubric.communicationRating +
    rubric.ownershipRating +
    rubric.collaborationRating +
    rubric.learningMindsetRating +
    rubric.teamFitRating;
  return Math.round((total / 8) * 100) / 100;
}

export function averageFinalPanelScore(rubric: {
  companyAwarenessRating: number;
  motivationRating: number;
  brandAlignmentRating: number;
  professionalismRating: number;
  communicationConfidenceRating: number;
  finalSuitabilityRating: number;
}) {
  const total =
    rubric.companyAwarenessRating +
    rubric.motivationRating +
    rubric.brandAlignmentRating +
    rubric.professionalismRating +
    rubric.communicationConfidenceRating +
    rubric.finalSuitabilityRating;
  return Math.round((total / 6) * 100) / 100;
}
