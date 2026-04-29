import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { toCsv } from "@/lib/utils";

export async function GET() {
  await requireAdmin();
  const results = await prisma.round1Result.findMany({
    orderBy: [{ rank: "asc" }],
    include: {
      candidate: {
        include: {
          user: true,
          testAssignment: { include: { questionSet: true } },
        },
      },
    },
  });

  const rows = results.map((r) => ({
    rank: r.rank ?? "",
    name: r.candidate.user.fullName,
    email: r.candidate.user.email,
    college: r.candidate.college,
    questionSet: r.candidate.testAssignment?.questionSet.name ?? "",
    scored: r.scoredMarks,
    total: r.totalMarks,
    percentage: r.percentage,
    passed: r.passed,
    shortlisted: r.shortlisted,
    status: r.candidate.status,
  }));

  const csv = toCsv(rows, [
    { key: "rank", header: "Rank" },
    { key: "name", header: "Name" },
    { key: "email", header: "Email" },
    { key: "college", header: "College" },
    { key: "questionSet", header: "Question Set" },
    { key: "scored", header: "Scored" },
    { key: "total", header: "Total" },
    { key: "percentage", header: "Percentage" },
    { key: "passed", header: "Passed" },
    { key: "shortlisted", header: "Shortlisted" },
    { key: "status", header: "Status" },
  ]);

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename=rankings-${new Date().toISOString().slice(0, 10)}.csv`,
    },
  });
}
