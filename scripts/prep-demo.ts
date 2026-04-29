/* eslint-disable no-console */
/**
 * Resets the seeded mock data into a clean "demo-ready" state for the
 * recording script (scripts/record-demo.ts).
 *
 * Idempotent — safe to re-run between recordings. Uses normal Prisma writes
 * only (no destructive migrate / push --force-reset).
 *
 *  - Removes any prior demo applicants (priya.demo.*@example.com).
 *  - Maya (ROUND_1_ASSIGNED): clears startedAt so the timer is fresh, deletes
 *    any in-progress answers, and trims any history beyond APPLIED → ASSIGNED.
 *  - Rohan (ROUND_1_SHORTLISTED): wipes any Round 2 evaluations + evaluator
 *    assignments left over from a previous demo run, trims history accordingly.
 *  - Round1Result.shortlisted is cleared so the rankings page can redo it.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Cleaning demo applicants…");
  await prisma.user.deleteMany({
    where: { email: { startsWith: "priya.demo." } },
  });

  console.log("Resetting Maya (Round 1 ready)…");
  const maya = await prisma.user.findUnique({
    where: { email: "maya@example.com" },
    include: { candidateProfile: true },
  });
  if (maya?.candidateProfile) {
    const profileId = maya.candidateProfile.id;
    const assignment = await prisma.candidateTestAssignment.findUnique({
      where: { candidateId: profileId },
    });
    if (assignment) {
      await prisma.candidateAnswer.deleteMany({
        where: { assignmentId: assignment.id },
      });
      await prisma.round1Result.deleteMany({
        where: { assignmentId: assignment.id },
      });
      await prisma.candidateTestAssignment.update({
        where: { id: assignment.id },
        data: { startedAt: null, submittedAt: null },
      });
    }
    await prisma.candidateProfile.update({
      where: { id: profileId },
      data: { status: "ROUND_1_ASSIGNED" },
    });
    await prisma.candidateStatusHistory.deleteMany({
      where: {
        candidateId: profileId,
        toStatus: { notIn: ["APPLIED", "ROUND_1_ASSIGNED"] },
      },
    });
  }

  console.log("Resetting Rohan (Round 1 shortlisted, no R2 yet)…");
  const rohan = await prisma.user.findUnique({
    where: { email: "rohan@example.com" },
    include: { candidateProfile: true },
  });
  if (rohan?.candidateProfile) {
    const profileId = rohan.candidateProfile.id;
    await prisma.evaluationRound2.deleteMany({ where: { candidateId: profileId } });
    await prisma.finalPanelEvaluation.deleteMany({ where: { candidateId: profileId } });
    await prisma.evaluatorAssignment.deleteMany({ where: { candidateId: profileId } });
    await prisma.candidateProfile.update({
      where: { id: profileId },
      data: { status: "ROUND_1_SHORTLISTED" },
    });
    await prisma.candidateStatusHistory.deleteMany({
      where: {
        candidateId: profileId,
        toStatus: {
          in: [
            "ROUND_2_SCHEDULED",
            "ROUND_2_COMPLETED",
            "FINAL_PANEL_SCHEDULED",
            "FINAL_PANEL_COMPLETED",
            "SELECTED",
            "REJECTED",
            "ON_HOLD",
          ],
        },
      },
    });
  }

  console.log("Clearing prior shortlist flags so admin can redo it on camera…");
  await prisma.round1Result.updateMany({ data: { shortlisted: false } });

  console.log("Resetting AppConfig defaults (cutoff 60 / topN 5)…");
  await prisma.appConfig.upsert({
    where: { id: "singleton" },
    update: { round1CutoffPct: 60, shortlistTopN: 5 },
    create: { id: "singleton", round1CutoffPct: 60, shortlistTopN: 5 },
  });

  console.log("Demo state ready.");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
