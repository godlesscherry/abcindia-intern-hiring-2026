import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { userCreateSchema } from "@/lib/validators";
import { ROLES } from "@/lib/workflow";

export async function POST(req: Request) {
  await requireAdmin();
  const body = await req.json().catch(() => null);
  const parsed = userCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const data = parsed.data;
  const existing = await prisma.user.findUnique({
    where: { email: data.email },
  });
  if (existing) {
    return NextResponse.json({ error: "Email already in use" }, { status: 409 });
  }
  const passwordHash = await hashPassword(data.password);
  const user = await prisma.user.create({
    data: {
      email: data.email,
      fullName: data.fullName,
      role: data.role,
      evaluatorRole:
        data.role === ROLES.EVALUATOR ? data.evaluatorRole ?? null : null,
      passwordHash,
    },
  });
  return NextResponse.json({ id: user.id });
}
