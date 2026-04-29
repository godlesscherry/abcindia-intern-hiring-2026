import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

async function destroy(req: Request) {
  const session = await getSession();
  session.destroy();
  return NextResponse.redirect(new URL("/login", req.url), { status: 303 });
}

export async function POST(req: Request) {
  return destroy(req);
}

export async function GET(req: Request) {
  return destroy(req);
}
