import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession, verifyPassword } from "@/lib/auth";
import { loginSchema } from "@/lib/validators";
import { defaultHomeFor } from "@/components/AppShell";
import { ROLES, type Role } from "@/lib/workflow";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return NextResponse.json(
      { error: "Invalid email or password" },
      { status: 401 }
    );
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    return NextResponse.json(
      { error: "Invalid email or password" },
      { status: 401 }
    );
  }

  const session = await getSession();
  session.userId = user.id;
  session.role = user.role as Role;
  session.email = user.email;
  session.fullName = user.fullName;
  await session.save();

  return NextResponse.json({
    redirectTo: defaultHomeFor((user.role as Role) ?? ROLES.CANDIDATE),
  });
}
