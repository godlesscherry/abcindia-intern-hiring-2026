"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, X } from "lucide-react";
import {
  QUESTION_CATEGORIES,
  QUESTION_CATEGORY_LABELS,
  type QuestionCategory,
} from "@/lib/workflow";

interface OptionInput {
  text: string;
  isCorrect: boolean;
}

const DEFAULT_OPTIONS: OptionInput[] = [
  { text: "", isCorrect: true },
  { text: "", isCorrect: false },
  { text: "", isCorrect: false },
  { text: "", isCorrect: false },
];

export function QuestionEditor({ questionSetId }: { questionSetId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [explanation, setExplanation] = useState("");
  const [category, setCategory] = useState<QuestionCategory>(
    QUESTION_CATEGORIES.CSE_FUNDAMENTALS
  );
  const [difficulty, setDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">(
    "MEDIUM"
  );
  const [marks, setMarks] = useState(1);
  const [options, setOptions] = useState<OptionInput[]>(DEFAULT_OPTIONS);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function reset() {
    setText("");
    setExplanation("");
    setCategory(QUESTION_CATEGORIES.CSE_FUNDAMENTALS);
    setDifficulty("MEDIUM");
    setMarks(1);
    setOptions(DEFAULT_OPTIONS.map((o) => ({ ...o })));
    setErr(null);
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="btn-primary">
        <Plus className="h-4 w-4" />
        Add question
      </button>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!options.some((o) => o.isCorrect)) {
      setErr("Mark at least one option as correct");
      return;
    }
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionSetId,
          text,
          explanation,
          category,
          difficulty,
          marks,
          options: options
            .filter((o) => o.text.trim())
            .map((o) => ({ text: o.text.trim(), isCorrect: o.isCorrect })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error ?? "Failed");
        return;
      }
      reset();
      setOpen(false);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="card card-body space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label">Category</label>
          <select
            className="input"
            value={category}
            onChange={(e) => setCategory(e.target.value as QuestionCategory)}
          >
            {(Object.keys(QUESTION_CATEGORY_LABELS) as QuestionCategory[]).map(
              (c) => (
                <option key={c} value={c}>
                  {QUESTION_CATEGORY_LABELS[c]}
                </option>
              )
            )}
          </select>
        </div>
        <div>
          <label className="label">Difficulty</label>
          <select
            className="input"
            value={difficulty}
            onChange={(e) =>
              setDifficulty(e.target.value as "EASY" | "MEDIUM" | "HARD")
            }
          >
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>
        </div>
        <div>
          <label className="label">Marks</label>
          <input
            type="number"
            className="input"
            min={1}
            max={20}
            value={marks}
            onChange={(e) => setMarks(Number(e.target.value))}
          />
        </div>
      </div>
      <div>
        <label className="label">Question</label>
        <textarea
          className="input"
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          required
        />
      </div>
      <div>
        <label className="label">Options</label>
        <div className="space-y-2">
          {options.map((o, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="radio"
                name="correct"
                checked={o.isCorrect}
                onChange={() =>
                  setOptions((prev) =>
                    prev.map((x, i) => ({ ...x, isCorrect: i === idx }))
                  )
                }
              />
              <input
                className="input flex-1"
                placeholder={`Option ${idx + 1}`}
                value={o.text}
                onChange={(e) =>
                  setOptions((prev) =>
                    prev.map((x, i) =>
                      i === idx ? { ...x, text: e.target.value } : x
                    )
                  )
                }
                required
              />
              <button
                type="button"
                onClick={() =>
                  setOptions((prev) => prev.filter((_, i) => i !== idx))
                }
                className="btn-ghost"
                disabled={options.length <= 2}
                title="Remove option"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() =>
            setOptions((prev) => [...prev, { text: "", isCorrect: false }])
          }
          className="btn-ghost mt-2"
          disabled={options.length >= 8}
        >
          <Plus className="h-4 w-4" />
          Add option
        </button>
      </div>
      <div>
        <label className="label">Explanation (optional)</label>
        <textarea
          className="input"
          rows={2}
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
        />
      </div>
      {err && (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {err}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save question"}
        </button>
        <button
          type="button"
          onClick={() => {
            reset();
            setOpen(false);
          }}
          className="btn-secondary"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
