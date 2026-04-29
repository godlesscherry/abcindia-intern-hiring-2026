import Link from "next/link";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { ShortlistControls } from "../rankings/ShortlistControls";

export default async function SettingsPage() {
  const config = await prisma.appConfig.findUnique({
    where: { id: "singleton" },
  });
  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Configure Round 1 cutoff, shortlist size, and exports."
      />
      <ShortlistControls
        cutoffPct={config?.round1CutoffPct ?? 60}
        topN={config?.shortlistTopN ?? 15}
      />
      <div className="card card-body">
        <p className="text-sm font-semibold text-slate-900">Exports</p>
        <p className="mt-1 text-sm text-slate-500">
          CSV exports for offline analysis.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            prefetch={false}
            href="/api/admin/export/candidates"
            className="btn-secondary"
          >
            Candidates CSV
          </Link>
          <Link
            prefetch={false}
            href="/api/admin/export/rankings"
            className="btn-secondary"
          >
            Rankings CSV
          </Link>
          <Link
            prefetch={false}
            href="/api/admin/export/final-results"
            className="btn-secondary"
          >
            Final results CSV
          </Link>
        </div>
      </div>
    </div>
  );
}
