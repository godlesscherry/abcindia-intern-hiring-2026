import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <div className="card card-body w-full max-w-md text-center">
        <h1 className="text-xl font-semibold text-slate-900">Access denied</h1>
        <p className="mt-2 text-sm text-slate-500">
          You don&apos;t have permission to view this page.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <Link href="/" className="btn-secondary">
            Go home
          </Link>
          <Link href="/login" className="btn-primary">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
