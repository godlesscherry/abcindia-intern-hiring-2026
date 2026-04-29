import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  ClipboardList,
  Users,
  Award,
  CheckCircle2,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { defaultHomeFor } from "@/components/AppShell";
import { ROLES, type Role } from "@/lib/workflow";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) redirect(defaultHomeFor((user.role as Role) ?? ROLES.CANDIDATE));

  const features = [
    {
      icon: ClipboardList,
      title: "Apply in minutes",
      description:
        "Share your resume, projects, and a quick story about why you want to intern with us.",
    },
    {
      icon: Award,
      title: "Take Round 1 online",
      description:
        "30-minute MCQ covering CSE fundamentals, AI/ML, DSA, and bar-raiser questions.",
    },
    {
      icon: Users,
      title: "Meet the panel",
      description:
        "Round 2 with a tech IC and manager, then a final panel discussion.",
    },
    {
      icon: CheckCircle2,
      title: "Hear back fast",
      description:
        "Track your application status from applied to selected, all in one place.",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-slate-50 to-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-600 text-white">
            IH
          </span>
          <span>ABC Fitness India Intern Hiring 2026</span>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/login" className="btn-ghost">
            Sign in
          </Link>
          <Link href="/apply" className="btn-primary">
            Apply now
          </Link>
        </div>
      </header>
      <section className="mx-auto max-w-4xl px-6 py-20 text-center">
        <span className="badge mb-4 border-brand-200 bg-brand-50 text-brand-700">
          Software Developer Internship · 2026
        </span>
        <h1 className="text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
          Build with us. Learn fast. Ship real things.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600">
          A clear, structured hiring process designed to find curious engineers
          who care about quality. Apply once, get tracked through every round,
          and hear back quickly.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/apply" className="btn-primary">
            Start your application
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/login" className="btn-secondary">
            I already have an account
          </Link>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-4 px-6 pb-20 sm:grid-cols-2 lg:grid-cols-4">
        {features.map((f) => (
          <div key={f.title} className="card card-body">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <f.icon className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-slate-900">{f.title}</p>
            <p className="mt-1 text-sm text-slate-500">{f.description}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
