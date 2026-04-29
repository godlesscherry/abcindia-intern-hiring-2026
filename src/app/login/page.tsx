import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "./LoginForm";
import { getCurrentUser } from "@/lib/auth";
import { defaultHomeFor } from "@/components/AppShell";
import { ROLES, type Role } from "@/lib/workflow";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(defaultHomeFor((user.role as Role) ?? ROLES.CANDIDATE));
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-base font-semibold text-slate-900"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-600 text-white">
              IH
            </span>
            <span>ABC Fitness India Intern Hiring 2026</span>
          </Link>
        </div>
        <div className="card card-body">
          <h1 className="text-xl font-semibold text-slate-900">Sign in</h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign in to manage candidates, evaluate, or track your application.
          </p>
          <LoginForm />
          <p className="mt-4 text-center text-sm text-slate-500">
            New candidate?{" "}
            <Link href="/apply" className="font-medium text-brand-600 hover:underline">
              Apply now
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
