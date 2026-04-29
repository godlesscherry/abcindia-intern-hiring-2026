import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { changeCandidateStatus } from "@/lib/status";
import { statusUpdateSchema } from "@/lib/validators";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = statusUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  try {
    await changeCandidateStatus({
      candidateId: id,
      toStatus: parsed.data.toStatus,
      changedById: admin.id,
      note: parsed.data.note || undefined,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Status update failed" },
      { status: 400 }
    );
  }
}
