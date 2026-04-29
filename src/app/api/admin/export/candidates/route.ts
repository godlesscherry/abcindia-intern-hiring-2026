import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { toCsv } from "@/lib/utils";

export async function GET() {
  await requireAdmin();
  const candidates = await prisma.candidateProfile.findMany({
    include: {
      user: true,
      round1Result: true,
      testAssignment: { include: { questionSet: true } },
    },
    orderBy: { appliedAt: "desc" },
  });

  const rows = candidates.map((c) => ({
    name: c.user.fullName,
    email: c.user.email,
    phone: c.phone,
    college: c.college,
    degree: c.degree,
    graduationYear: c.graduationYear,
    skills: c.skills,
    githubUrl: c.githubUrl ?? "",
    linkedinUrl: c.linkedinUrl ?? "",
    portfolioUrl: c.portfolioUrl ?? "",
    status: c.status,
    appliedAt: c.appliedAt.toISOString(),
    questionSet: c.testAssignment?.questionSet.name ?? "",
    submittedAt: c.testAssignment?.submittedAt?.toISOString() ?? "",
    scoredMarks: c.round1Result?.scoredMarks ?? "",
    totalMarks: c.round1Result?.totalMarks ?? "",
    percentage: c.round1Result?.percentage ?? "",
    rank: c.round1Result?.rank ?? "",
    passed: c.round1Result?.passed ?? "",
    shortlisted: c.round1Result?.shortlisted ?? "",
  }));

  const csv = toCsv(rows, [
    { key: "name", header: "Name" },
    { key: "email", header: "Email" },
    { key: "phone", header: "Phone" },
    { key: "college", header: "College" },
    { key: "degree", header: "Degree" },
    { key: "graduationYear", header: "Graduation Year" },
    { key: "skills", header: "Skills" },
    { key: "githubUrl", header: "GitHub" },
    { key: "linkedinUrl", header: "LinkedIn" },
    { key: "portfolioUrl", header: "Portfolio" },
    { key: "status", header: "Status" },
    { key: "appliedAt", header: "Applied At" },
    { key: "questionSet", header: "Question Set" },
    { key: "submittedAt", header: "R1 Submitted At" },
    { key: "scoredMarks", header: "R1 Scored" },
    { key: "totalMarks", header: "R1 Total" },
    { key: "percentage", header: "R1 %" },
    { key: "rank", header: "Rank" },
    { key: "passed", header: "Passed" },
    { key: "shortlisted", header: "Shortlisted" },
  ]);

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename=candidates-${new Date().toISOString().slice(0, 10)}.csv`,
    },
  });
}
