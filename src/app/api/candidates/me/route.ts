import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireCandidate } from "@/lib/auth";
import { candidateProfileUpdateSchema } from "@/lib/validators";

export async function PATCH(req: Request) {
  const user = await requireCandidate();
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = candidateProfileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const data = parsed.data;
  await prisma.user.update({
    where: { id: user.id },
    data: {
      fullName: data.fullName,
      candidateProfile: {
        update: {
          phone: data.phone,
          college: data.college,
          degree: data.degree,
          graduationYear: data.graduationYear,
          githubUrl: data.githubUrl || null,
          linkedinUrl: data.linkedinUrl || null,
          portfolioUrl: data.portfolioUrl || null,
          skills: data.skills,
          projects: data.projects,
          priorExperience: data.priorExperience || null,
          whyInternship: data.whyInternship,
        },
      },
    },
  });
  return NextResponse.json({ ok: true });
}
