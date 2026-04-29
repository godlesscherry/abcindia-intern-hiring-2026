"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { RubricRow } from "@/components/RubricRow";
import { FINAL_DECISIONS } from "@/lib/workflow";

interface ExistingEvaluation {
  companyAwarenessRating: number;
  companyAwarenessComment: string | null;
  motivationRating: number;
  motivationComment: string | null;
  brandAlignmentRating: number;
  brandAlignmentComment: string | null;
  professionalismRating: number;
  professionalismComment: string | null;
  communicationConfidenceRating: number;
  communicationConfidenceComment: string | null;
  finalSuitabilityRating: number;
  finalSuitabilityComment: string | null;
  finalDecision: string;
  notes: string | null;
}

const FIELDS: { key: string; label: string; description: string }[] = [
  {
    key: "companyAwareness",
    label: "Company awareness",
    description: "Knowledge of our products, mission, and recent work.",
  },
  {
    key: "motivation",
    label: "Motivation for internship",
    description: "Why this internship — clarity and authenticity.",
  },
  {
    key: "brandAlignment",
    label: "Brand alignment",
    description: "Values alignment with how we work.",
  },
  {
    key: "professionalism",
    label: "Professionalism",
    description: "Attitude, etiquette, preparedness.",
  },
  {
    key: "communicationConfidence",
    label: "Communication confidence",
    description: "Composure, clarity under pressure.",
  },
  {
    key: "finalSuitability",
    label: "Final suitability",
    description: "Overall fit for the internship.",
  },
];

interface Rubric {
  rating: number;
  comment: string;
}

export function FinalPanelForm({
  candidateId,
  initial,
}: {
  candidateId: string;
  initial: ExistingEvaluation | null;
}) {
  const router = useRouter();
  const [decision, setDecision] = useState(
    initial?.finalDecision ?? FINAL_DECISIONS.HIRE
  );
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [rubric, setRubric] = useState<Record<string, Rubric>>(() => {
    const r: Record<string, Rubric> = {};
    for (const f of FIELDS) {
      const ratingKey = `${f.key}Rating` as keyof ExistingEvaluation;
      const commentKey = `${f.key}Comment` as keyof ExistingEvaluation;
      r[f.key] = {
        rating: (initial?.[ratingKey] as number) ?? 3,
        comment: (initial?.[commentKey] as string | null) ?? "",
      };
    }
    return r;
  });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  function setField(key: string, rating: number, comment: string) {
    setRubric((prev) => ({ ...prev, [key]: { rating, comment } }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr(null);
    setMsg(null);
    try {
      const payload: Record<string, unknown> = {
        candidateId,
        finalDecision: decision,
        notes,
      };
      for (const f of FIELDS) {
        payload[`${f.key}Rating`] = rubric[f.key].rating;
        payload[`${f.key}Comment`] = rubric[f.key].comment;
      }
      const res = await fetch("/api/evaluator/final-panel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error ?? "Failed");
        return;
      }
      setMsg(initial ? "Evaluation updated" : "Evaluation submitted");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="card card-body">
        <label className="label">Final decision</label>
        <select
          className="input"
          value={decision}
          onChange={(e) => setDecision(e.target.value)}
        >
          <option value={FINAL_DECISIONS.HIRE}>Hire</option>
          <option value={FINAL_DECISIONS.HOLD}>Hold</option>
          <option value={FINAL_DECISIONS.REJECT}>Reject</option>
        </select>
      </div>
      <div className="card">
        <div className="card-header">
          <p className="text-sm font-semibold text-slate-900">Final panel rubric</p>
          <span className="text-xs text-slate-500">Rate 1 (poor) to 5 (excellent)</span>
        </div>
        <div className="card-body space-y-3">
          {FIELDS.map((f) => (
            <RubricRow
              key={f.key}
              label={f.label}
              description={f.description}
              rating={rubric[f.key].rating}
              comment={rubric[f.key].comment}
              onChange={(rating, comment) => setField(f.key, rating, comment)}
            />
          ))}
        </div>
      </div>
      <div className="card card-body">
        <label className="label">Overall notes</label>
        <textarea
          className="input"
          rows={4}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      {err && (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {err}
        </p>
      )}
      {msg && (
        <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {msg}
        </p>
      )}

      <button type="submit" className="btn-primary" disabled={loading}>
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : initial ? (
          "Update evaluation"
        ) : (
          "Submit evaluation"
        )}
      </button>
    </form>
  );
}
