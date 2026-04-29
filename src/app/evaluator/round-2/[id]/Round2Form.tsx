"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { RubricRow } from "@/components/RubricRow";
import { EVALUATOR_ROLES, ROUND2_RECOMMENDATIONS } from "@/lib/workflow";

interface ExistingEvaluation {
  id: string;
  evaluatorRole: string;
  dsaRating: number;
  dsaComment: string | null;
  designThinkingRating: number;
  designThinkingComment: string | null;
  resumeRating: number;
  resumeComment: string | null;
  communicationRating: number;
  communicationComment: string | null;
  ownershipRating: number;
  ownershipComment: string | null;
  collaborationRating: number;
  collaborationComment: string | null;
  learningMindsetRating: number;
  learningMindsetComment: string | null;
  teamFitRating: number;
  teamFitComment: string | null;
  recommendation: string;
  notes: string | null;
}

interface Rubric {
  rating: number;
  comment: string;
}

const FIELDS: {
  key: string;
  label: string;
  description: string;
  group: "tech" | "manager";
}[] = [
  {
    key: "dsa",
    label: "DSA",
    description: "Strength on data structures and algorithms.",
    group: "tech",
  },
  {
    key: "designThinking",
    label: "Design thinking",
    description: "Approach to system / module design and trade-offs.",
    group: "tech",
  },
  {
    key: "resume",
    label: "Resume / project knowledge",
    description: "Depth on their resume claims and projects.",
    group: "tech",
  },
  {
    key: "communication",
    label: "Communication",
    description: "Clarity of thought and articulation.",
    group: "manager",
  },
  {
    key: "ownership",
    label: "Ownership",
    description: "Drive, accountability, follow-through.",
    group: "manager",
  },
  {
    key: "collaboration",
    label: "Collaboration",
    description: "Working with peers, openness to feedback.",
    group: "manager",
  },
  {
    key: "learningMindset",
    label: "Learning mindset",
    description: "Curiosity, ability to learn from experience.",
    group: "manager",
  },
  {
    key: "teamFit",
    label: "Team fit",
    description: "Alignment with team values and ways of working.",
    group: "manager",
  },
];

export function Round2Form({
  candidateId,
  evaluatorRole,
  initial,
}: {
  candidateId: string;
  evaluatorRole: string;
  initial: ExistingEvaluation | null;
}) {
  const router = useRouter();
  const [role, setRole] = useState(initial?.evaluatorRole ?? evaluatorRole);
  const [recommendation, setRecommendation] = useState(
    initial?.recommendation ?? ROUND2_RECOMMENDATIONS.HIRE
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
        evaluatorRole: role,
        recommendation,
        notes,
      };
      for (const f of FIELDS) {
        payload[`${f.key}Rating`] = rubric[f.key].rating;
        payload[`${f.key}Comment`] = rubric[f.key].comment;
      }
      const res = await fetch("/api/evaluator/round-2", {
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
    <form className="space-y-4" onSubmit={submit}>
      <div className="card card-body grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">Your role on this panel</label>
          <select
            className="input"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value={EVALUATOR_ROLES.TECHNICAL}>Technical IC</option>
            <option value={EVALUATOR_ROLES.MANAGER}>Manager</option>
            <option value={EVALUATOR_ROLES.PANEL}>Panel</option>
          </select>
        </div>
        <div>
          <label className="label">Overall recommendation</label>
          <select
            className="input"
            value={recommendation}
            onChange={(e) => setRecommendation(e.target.value)}
          >
            <option value={ROUND2_RECOMMENDATIONS.STRONG_HIRE}>Strong hire</option>
            <option value={ROUND2_RECOMMENDATIONS.HIRE}>Hire</option>
            <option value={ROUND2_RECOMMENDATIONS.HOLD}>Hold</option>
            <option value={ROUND2_RECOMMENDATIONS.NO_HIRE}>No hire</option>
          </select>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <p className="text-sm font-semibold text-slate-900">Technical</p>
          <span className="text-xs text-slate-500">Rate 1 (poor) to 5 (excellent)</span>
        </div>
        <div className="card-body space-y-3">
          {FIELDS.filter((f) => f.group === "tech").map((f) => (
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

      <div className="card">
        <div className="card-header">
          <p className="text-sm font-semibold text-slate-900">Manager</p>
        </div>
        <div className="card-body space-y-3">
          {FIELDS.filter((f) => f.group === "manager").map((f) => (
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
          placeholder="Free-form summary, signal & concerns, follow-up suggestions"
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
