import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await requireAdmin();
  const { id } = await params;
  const q = await prisma.question.findUnique({
    where: { id },
    include: { questionSet: true },
  });
  if (!q) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prisma.question.delete({ where: { id } });
  return NextResponse.redirect(
    new URL(`/admin/question-sets/${q.questionSetId}`, req.url),
    { status: 303 }
  );
}
