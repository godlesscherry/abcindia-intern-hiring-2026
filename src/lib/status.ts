import { prisma } from "./db";
import { canTransition, isStatus, type Status } from "./workflow";

interface ChangeStatusInput {
  candidateId: string;
  toStatus: Status;
  changedById?: string | null;
  note?: string;
  /** When true, skip the canTransition guard (use for system-driven changes). */
  force?: boolean;
}

/**
 * Centralised status transition with audit log. Always use this rather than
 * mutating CandidateProfile.status directly.
 */
export async function changeCandidateStatus({
  candidateId,
  toStatus,
  changedById,
  note,
  force,
}: ChangeStatusInput) {
  if (!isStatus(toStatus)) throw new Error(`Invalid status: ${toStatus}`);

  const candidate = await prisma.candidateProfile.findUnique({
    where: { id: candidateId },
  });
  if (!candidate) throw new Error("Candidate not found");

  const fromStatus = candidate.status as Status;
  if (fromStatus === toStatus) return candidate;
  if (!force && !canTransition(fromStatus, toStatus)) {
    throw new Error(
      `Invalid status transition from ${fromStatus} to ${toStatus}`
    );
  }

  const [updated] = await prisma.$transaction([
    prisma.candidateProfile.update({
      where: { id: candidateId },
      data: { status: toStatus },
    }),
    prisma.candidateStatusHistory.create({
      data: {
        candidateId,
        fromStatus,
        toStatus,
        changedById: changedById ?? null,
        note: note ?? null,
      },
    }),
  ]);

  return updated;
}
