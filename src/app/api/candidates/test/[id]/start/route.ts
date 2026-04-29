import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireCandidate } from "@/lib/auth";
import { STATUSES } from "@/lib/workflow";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireCandidate();
  const { id } = await params;
  const assignment = await prisma.candidateTestAssignment.findUnique({
    where: { id },
    include: { candidate: true },
  });
  if (!assignment) {
    return NextResponse.json({ error: "Assignment not found" }, { status: 404 });
  }
  if (assignment.candidate.userId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (assignment.submittedAt) {
    return NextResponse.json(
      { error: "Test already submitted" },
      { status: 409 }
    );
  }
  if (assignment.candidate.status !== STATUSES.ROUND_1_ASSIGNED) {
    return NextResponse.json(
      { error: "Test is not active for your status" },
      { status: 409 }
    );
  }
  const startedAt = assignment.startedAt ?? new Date();
  if (!assignment.startedAt) {
    await prisma.candidateTestAssignment.update({
      where: { id },
      data: { startedAt },
    });
  }
  return NextResponse.json({ startedAt: startedAt.toISOString() });
}
