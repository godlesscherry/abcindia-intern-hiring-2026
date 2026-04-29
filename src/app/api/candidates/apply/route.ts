import { NextResponse } from "next/server";
import path from "node:path";
import { writeFile, mkdir } from "node:fs/promises";
import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { getSession, hashPassword } from "@/lib/auth";
import { candidateRegisterSchema } from "@/lib/validators";
import { ROLES, STATUSES } from "@/lib/workflow";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export async function POST(req: Request) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const raw = {
    fullName: String(formData.get("fullName") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    college: String(formData.get("college") ?? ""),
    degree: String(formData.get("degree") ?? ""),
    graduationYear: Number(formData.get("graduationYear")),
    githubUrl: String(formData.get("githubUrl") ?? ""),
    linkedinUrl: String(formData.get("linkedinUrl") ?? ""),
    portfolioUrl: String(formData.get("portfolioUrl") ?? ""),
    skills: String(formData.get("skills") ?? ""),
    projects: String(formData.get("projects") ?? ""),
    priorExperience: String(formData.get("priorExperience") ?? ""),
    whyInternship: String(formData.get("whyInternship") ?? ""),
  };
  const parsed = candidateRegisterSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const data = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists" },
      { status: 409 }
    );
  }

  let resumeUrl: string | null = null;
  let resumeFileName: string | null = null;
  const resume = formData.get("resume");
  if (resume instanceof File && resume.size > 0) {
    if (resume.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "Resume must be smaller than 5 MB" },
        { status: 400 }
      );
    }
    if (resume.type && !ALLOWED_MIME.has(resume.type)) {
      return NextResponse.json(
        { error: "Resume must be a PDF or DOC/DOCX" },
        { status: 400 }
      );
    }
    const ext = path.extname(resume.name) || ".pdf";
    const safeExt = /^\.[a-zA-Z0-9]+$/.test(ext) ? ext.toLowerCase() : ".pdf";
    const fileId = crypto.randomBytes(16).toString("hex");
    const fileName = `${fileId}${safeExt}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadDir, { recursive: true });
    const buf = Buffer.from(await resume.arrayBuffer());
    await writeFile(path.join(uploadDir, fileName), buf);
    resumeUrl = `/uploads/${fileName}`;
    resumeFileName = resume.name;
  }

  const passwordHash = await hashPassword(data.password);

  const user = await prisma.user.create({
    data: {
      email: data.email,
      fullName: data.fullName,
      role: ROLES.CANDIDATE,
      passwordHash,
      candidateProfile: {
        create: {
          phone: data.phone,
          college: data.college,
          degree: data.degree,
          graduationYear: data.graduationYear,
          githubUrl: data.githubUrl || null,
          linkedinUrl: data.linkedinUrl || null,
          portfolioUrl: data.portfolioUrl || null,
          resumeUrl,
          resumeFileName,
          skills: data.skills,
          projects: data.projects,
          priorExperience: data.priorExperience || null,
          whyInternship: data.whyInternship,
          status: STATUSES.APPLIED,
          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: STATUSES.APPLIED,
              note: "Application submitted",
            },
          },
        },
      },
    },
  });

  const session = await getSession();
  session.userId = user.id;
  session.role = ROLES.CANDIDATE;
  session.email = user.email;
  session.fullName = user.fullName;
  await session.save();

  return NextResponse.json({ ok: true });
}
