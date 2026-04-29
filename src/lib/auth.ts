import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getIronSession, type SessionOptions } from "iron-session";
import bcrypt from "bcryptjs";
import { prisma } from "./db";
import { ROLES, type Role } from "./workflow";

export interface SessionData {
  userId?: string;
  role?: Role;
  email?: string;
  fullName?: string;
}

const SESSION_SECRET = process.env.SESSION_SECRET;
if (!SESSION_SECRET || SESSION_SECRET.length < 32) {
  throw new Error(
    "SESSION_SECRET must be set to a string of at least 32 characters in .env"
  );
}

export const sessionOptions: SessionOptions = {
  password: SESSION_SECRET,
  cookieName: "intern_hiring_session",
  cookieOptions: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  },
};

export async function getSession() {
  const cookieStore = await cookies();
  return getIronSession<SessionData>(cookieStore, sessionOptions);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session.userId) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: { candidateProfile: true },
  });
  if (!user) return null;
  return user;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(...roles: Role[]) {
  const user = await requireUser();
  if (!roles.includes(user.role as Role)) {
    redirect("/forbidden");
  }
  return user;
}

export async function requireAdmin() {
  return requireRole(ROLES.ADMIN);
}

export async function requireEvaluator() {
  return requireRole(ROLES.EVALUATOR, ROLES.ADMIN);
}

export async function requireCandidate() {
  return requireRole(ROLES.CANDIDATE);
}

// ----------------------------------------------------------------------------
// Password helpers
// ----------------------------------------------------------------------------

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}
