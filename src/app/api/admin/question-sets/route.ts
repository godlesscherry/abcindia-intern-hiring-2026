import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { questionSetSchema } from "@/lib/validators";

export async function POST(req: Request) {
  await requireAdmin();
  const body = await req.json().catch(() => null);
  const parsed = questionSetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  try {
    const set = await prisma.questionSet.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description || null,
        durationMin: parsed.data.durationMin,
        isActive: parsed.data.isActive,
      },
    });
    return NextResponse.json({ id: set.id });
  } catch (err) {
    return NextResponse.json(
      { error: "A set with that name already exists" },
      { status: 409 }
    );
  }
}
