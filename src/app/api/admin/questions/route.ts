import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { questionSchema } from "@/lib/validators";

export async function POST(req: Request) {
  await requireAdmin();
  const body = await req.json().catch(() => null);
  const parsed = questionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const data = parsed.data;
  if (!data.options.some((o) => o.isCorrect)) {
    return NextResponse.json(
      { error: "Mark at least one option as correct" },
      { status: 400 }
    );
  }
  const last = await prisma.question.findFirst({
    where: { questionSetId: data.questionSetId },
    orderBy: { order: "desc" },
  });
  const order = (last?.order ?? -1) + 1;
  const question = await prisma.question.create({
    data: {
      questionSetId: data.questionSetId,
      category: data.category,
      difficulty: data.difficulty,
      marks: data.marks,
      text: data.text,
      explanation: data.explanation || null,
      order,
      options: {
        create: data.options.map((o, idx) => ({
          text: o.text,
          isCorrect: o.isCorrect,
          order: idx,
        })),
      },
    },
  });
  return NextResponse.json({ id: question.id });
}
