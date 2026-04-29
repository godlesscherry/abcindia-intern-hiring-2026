import Link from "next/link";
import { LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { ROLES, type Role } from "@/lib/workflow";

interface NavItem {
  href: string;
  label: string;
}

const NAV: Record<Role, NavItem[]> = {
  ADMIN: [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/candidates", label: "Candidates" },
    { href: "/admin/rankings", label: "Rankings" },
    { href: "/admin/question-sets", label: "Question Sets" },
    { href: "/admin/users", label: "Users" },
    { href: "/admin/settings", label: "Settings" },
  ],
  EVALUATOR: [
    { href: "/evaluator", label: "Dashboard" },
    { href: "/evaluator/round-2", label: "Round 2" },
    { href: "/evaluator/final-panel", label: "Final Panel" },
  ],
  CANDIDATE: [
    { href: "/candidate", label: "My Application" },
    { href: "/candidate/profile", label: "Profile" },
  ],
};

const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Admin",
  EVALUATOR: "Evaluator",
  CANDIDATE: "Candidate",
};

export function AppShell({
  user,
  children,
}: {
  user: { fullName: string; email: string; role: string };
  children: ReactNode;
}) {
  const role = (user.role as Role) ?? ROLES.CANDIDATE;
  const navItems = NAV[role] ?? [];
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-8">
            <Link
              href={defaultHomeFor(role)}
              className="flex items-center gap-2 text-base font-semibold text-slate-900"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-600 text-white">
                IH
              </span>
              <span>ABC Fitness India Intern Hiring 2026</span>
            </Link>
            <nav className="hidden items-center gap-1 md:flex">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right md:block">
              <p className="text-sm font-medium text-slate-900">
                {user.fullName}
              </p>
              <p className="text-xs text-slate-500">
                {ROLE_LABELS[role]} · {user.email}
              </p>
            </div>
            <form action="/api/auth/logout" method="post">
              <button className="btn-ghost" title="Sign out" type="submit">
                <LogOut className="h-4 w-4" />
                <span className="sr-only">Sign out</span>
              </button>
            </form>
          </div>
        </div>
        <nav className="md:hidden border-t border-slate-200 px-4 py-2">
          <div className="flex flex-wrap gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
    </div>
  );
}

export function defaultHomeFor(role: Role) {
  if (role === ROLES.ADMIN) return "/admin";
  if (role === ROLES.EVALUATOR) return "/evaluator";
  return "/candidate";
}
