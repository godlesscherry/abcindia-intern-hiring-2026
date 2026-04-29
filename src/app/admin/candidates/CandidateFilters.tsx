"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";

interface Props {
  initialQ: string;
  initialStatus: string;
  initialShortlisted: boolean;
  statusOptions: { value: string; label: string }[];
}

export function CandidateFilters({
  initialQ,
  initialStatus,
  initialShortlisted,
  statusOptions,
}: Props) {
  const router = useRouter();
  const search = useSearchParams();
  const [q, setQ] = useState(initialQ);
  const [status, setStatus] = useState(initialStatus);
  const [shortlisted, setShortlisted] = useState(initialShortlisted);

  function apply() {
    const params = new URLSearchParams(search.toString());
    if (q) params.set("q", q);
    else params.delete("q");
    if (status) params.set("status", status);
    else params.delete("status");
    if (shortlisted) params.set("shortlisted", "1");
    else params.delete("shortlisted");
    router.push(`?${params.toString()}`);
  }

  function reset() {
    setQ("");
    setStatus("");
    setShortlisted(false);
    router.push("?");
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
      className="card card-body flex flex-wrap items-end gap-3"
    >
      <div className="min-w-[220px] flex-1">
        <label className="label" htmlFor="search">Search</label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="search"
            className="input pl-9"
            placeholder="Name, email, college, skills"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="status">Status</label>
        <select
          id="status"
          className="input"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All statuses</option>
          {statusOptions.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={shortlisted}
          onChange={(e) => setShortlisted(e.target.checked)}
        />
        Shortlisted only
      </label>
      <div className="flex items-center gap-2">
        <button type="submit" className="btn-primary">
          Apply
        </button>
        <button type="button" onClick={reset} className="btn-secondary">
          Reset
        </button>
      </div>
    </form>
  );
}
