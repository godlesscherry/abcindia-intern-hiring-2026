"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export function ShortlistControls({
  cutoffPct,
  topN,
}: {
  cutoffPct: number;
  topN: number;
}) {
  const router = useRouter();
  const [cutoff, setCutoff] = useState(cutoffPct);
  const [n, setN] = useState(topN);
  const [savingConfig, setSavingConfig] = useState(false);
  const [running, setRunning] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function saveConfig() {
    setErr(null);
    setMsg(null);
    setSavingConfig(true);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ round1CutoffPct: cutoff, shortlistTopN: n }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error ?? "Failed to save");
        return;
      }
      setMsg("Settings saved.");
      router.refresh();
    } finally {
      setSavingConfig(false);
    }
  }

  async function runShortlist(rejectRest: boolean) {
    setErr(null);
    setMsg(null);
    setRunning(true);
    try {
      const res = await fetch("/api/admin/shortlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cutoffPct: cutoff,
          topN: n,
          rejectRest,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error ?? "Failed to shortlist");
        return;
      }
      setMsg(
        `Shortlisted ${data.shortlistedCount}; ${data.rejectedCount ?? 0} rejected.`
      );
      router.refresh();
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="card card-body grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">Cutoff percentage</label>
          <input
            type="number"
            min={0}
            max={100}
            className="input"
            value={cutoff}
            onChange={(e) => setCutoff(Number(e.target.value))}
          />
        </div>
        <div>
          <label className="label">Shortlist Top N</label>
          <input
            type="number"
            min={1}
            max={100}
            className="input"
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
          />
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <button
          onClick={saveConfig}
          className="btn-secondary"
          disabled={savingConfig}
        >
          {savingConfig ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save settings"}
        </button>
        <button
          onClick={() => runShortlist(false)}
          className="btn-primary"
          disabled={running}
        >
          {running ? <Loader2 className="h-4 w-4 animate-spin" /> : "Shortlist top N"}
        </button>
        <button
          onClick={() => runShortlist(true)}
          className="btn-danger"
          disabled={running}
          title="Shortlist top N and reject candidates below the cutoff"
        >
          Shortlist & reject below cutoff
        </button>
      </div>
      {err && (
        <p className="sm:col-span-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {err}
        </p>
      )}
      {msg && (
        <p className="sm:col-span-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {msg}
        </p>
      )}
    </div>
  );
}
