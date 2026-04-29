"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpDown } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";

interface Row {
  id: string;
  candidateId: string;
  rank: number;
  name: string;
  email: string;
  college: string;
  questionSet: string;
  scoredMarks: number;
  totalMarks: number;
  percentage: number;
  passed: boolean;
  shortlisted: boolean;
  status: string;
}

type SortKey = "rank" | "name" | "scoredMarks" | "percentage";

export function RankingTable({ rows }: { rows: Row[] }) {
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [asc, setAsc] = useState(true);

  const sorted = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === "number" && typeof bv === "number") {
        return asc ? av - bv : bv - av;
      }
      return asc
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
    return copy;
  }, [rows, sortKey, asc]);

  function toggle(key: SortKey) {
    if (sortKey === key) {
      setAsc(!asc);
    } else {
      setSortKey(key);
      setAsc(key === "rank");
    }
  }

  return (
    <div className="card overflow-hidden">
      <table className="table">
        <thead>
          <tr>
            <Th sortKey="rank" current={sortKey} asc={asc} onSort={toggle}>
              Rank
            </Th>
            <Th sortKey="name" current={sortKey} asc={asc} onSort={toggle}>
              Candidate
            </Th>
            <th>College</th>
            <th>Set</th>
            <Th
              sortKey="scoredMarks"
              current={sortKey}
              asc={asc}
              onSort={toggle}
            >
              Score
            </Th>
            <Th sortKey="percentage" current={sortKey} asc={asc} onSort={toggle}>
              %
            </Th>
            <th>Pass</th>
            <th>Shortlisted</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={r.id}>
              <td className="font-semibold text-slate-900">{r.rank || "—"}</td>
              <td>
                <Link
                  href={`/admin/candidates/${r.candidateId}`}
                  className="font-medium text-slate-900 hover:underline"
                >
                  {r.name}
                </Link>
                <p className="text-xs text-slate-500">{r.email}</p>
              </td>
              <td>{r.college}</td>
              <td>{r.questionSet}</td>
              <td>
                {r.scoredMarks}/{r.totalMarks}
              </td>
              <td className="font-medium">{r.percentage}%</td>
              <td>
                {r.passed ? (
                  <span className="badge border-emerald-200 bg-emerald-50 text-emerald-700">
                    Pass
                  </span>
                ) : (
                  <span className="badge border-rose-200 bg-rose-50 text-rose-700">
                    Fail
                  </span>
                )}
              </td>
              <td>
                {r.shortlisted ? (
                  <span className="badge border-indigo-200 bg-indigo-50 text-indigo-700">
                    Yes
                  </span>
                ) : (
                  <span className="text-slate-400">—</span>
                )}
              </td>
              <td>
                <StatusBadge status={r.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Th({
  children,
  sortKey,
  current,
  asc,
  onSort,
}: {
  children: React.ReactNode;
  sortKey: SortKey;
  current: SortKey;
  asc: boolean;
  onSort: (k: SortKey) => void;
}) {
  const active = sortKey === current;
  return (
    <th>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`flex items-center gap-1 ${
          active ? "text-slate-900" : "text-slate-600"
        }`}
      >
        {children}
        <ArrowUpDown
          className={`h-3 w-3 ${active ? "" : "opacity-40"} ${
            active && !asc ? "rotate-180" : ""
          }`}
        />
      </button>
    </th>
  );
}
