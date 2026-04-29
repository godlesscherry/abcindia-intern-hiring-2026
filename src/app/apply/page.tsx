import Link from "next/link";
import { redirect } from "next/navigation";
import { ApplyForm } from "./ApplyForm";
import { getCurrentUser } from "@/lib/auth";
import { defaultHomeFor } from "@/components/AppShell";
import { ROLES, type Role } from "@/lib/workflow";

export default async function ApplyPage() {
  const user = await getCurrentUser();
  if (user) redirect(defaultHomeFor((user.role as Role) ?? ROLES.CANDIDATE));
  return (
    <div className="min-h-screen bg-slate-50 px-6 py-12">
      <div className="mx-auto max-w-3xl">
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
          <h1 className="text-2xl font-semibold text-slate-900">
            Software Developer Internship Application
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            All fields are required unless marked optional. After submitting
            you&apos;ll receive a candidate account to track your application.
          </p>
          <ApplyForm />
          <p className="mt-4 text-center text-sm text-slate-500">
            Already applied?{" "}
            <Link
              href="/login"
              className="font-medium text-brand-600 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
