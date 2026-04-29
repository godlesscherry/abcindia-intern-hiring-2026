"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, Loader2 } from "lucide-react";
import { QUESTION_CATEGORY_LABELS, type QuestionCategory } from "@/lib/workflow";

interface TestQuestion {
  id: string;
  text: string;
  category: string;
  marks: number;
  options: { id: string; text: string }[];
}

interface Props {
  assignmentId: string;
  durationMin: number;
  questionSetName: string;
  questions: TestQuestion[];
  startedAtIso: string | null;
}

export function TestRunner({
  assignmentId,
  durationMin,
  questionSetName,
  questions,
  startedAtIso,
}: Props) {
  const router = useRouter();
  const [started, setStarted] = useState(!!startedAtIso);
  const [startedAt, setStartedAt] = useState<Date | null>(
    startedAtIso ? new Date(startedAtIso) : null
  );
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const submittedRef = useRef(false);

  useEffect(() => {
    if (!startedAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [startedAt]);

  const totalMs = durationMin * 60 * 1000;
  const elapsed = startedAt ? now - startedAt.getTime() : 0;
  const remainingMs = Math.max(0, totalMs - elapsed);
  const minutes = Math.floor(remainingMs / 60000);
  const seconds = Math.floor((remainingMs % 60000) / 1000);

  const answeredCount = useMemo(
    () => Object.values(answers).filter(Boolean).length,
    [answers]
  );

  useEffect(() => {
    if (started && remainingMs <= 0 && !submittedRef.current) {
      submittedRef.current = true;
      void submit(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingMs, started]);

  async function startTest() {
    try {
      const res = await fetch(`/api/candidates/test/${assignmentId}/start`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not start test");
        return;
      }
      setStarted(true);
      setStartedAt(new Date(data.startedAt));
    } catch {
      setError("Network error");
    }
  }

  async function submit(autoSubmitted = false) {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/candidates/test/${assignmentId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, autoSubmitted }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Submission failed");
        submittedRef.current = false;
        return;
      }
      router.push("/candidate?submitted=1");
      router.refresh();
    } catch {
      setError("Network error");
      submittedRef.current = false;
    } finally {
      setSubmitting(false);
    }
  }

  if (!started) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="card card-body">
          <h1 className="text-xl font-semibold text-slate-900">
            Round 1 — {questionSetName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            You&apos;ll have <strong>{durationMin} minutes</strong> for{" "}
            <strong>{questions.length}</strong> multiple-choice questions.
          </p>
          <ul className="mt-4 space-y-2 rounded-md bg-slate-50 p-4 text-sm text-slate-600">
            <li>· You can only submit the test once.</li>
            <li>· The timer starts as soon as you click &quot;Start&quot;.</li>
            <li>· Auto-submission happens when the timer reaches zero.</li>
            <li>· Stay on this tab — closing it will not pause the timer.</li>
          </ul>
          {error && (
            <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          )}
          <button onClick={startTest} className="btn-primary mt-6 w-full">
            Start the test
          </button>
        </div>
      </div>
    );
  }

  const q = questions[currentIdx];

  return (
    <div className="mx-auto max-w-3xl">
      <div className="sticky top-0 z-10 -mx-6 border-b border-slate-200 bg-white px-6 py-3 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-slate-900">
            {questionSetName}
          </p>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500">
              {answeredCount}/{questions.length} answered
            </span>
            <span
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium ${
                remainingMs < 60000
                  ? "bg-rose-100 text-rose-700"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              <Clock className="h-4 w-4" />
              {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_220px]">
        <div className="card card-body">
          <p className="text-xs font-medium uppercase tracking-wide text-brand-700">
            {QUESTION_CATEGORY_LABELS[q.category as QuestionCategory] ?? q.category}
            <span className="mx-2 text-slate-300">·</span>
            <span className="text-slate-500">
              {q.marks} mark{q.marks > 1 ? "s" : ""}
            </span>
          </p>
          <p className="mt-2 text-sm text-slate-500">
            Question {currentIdx + 1} of {questions.length}
          </p>
          <p className="mt-3 whitespace-pre-wrap text-base text-slate-900">
            {q.text}
          </p>
          <div className="mt-5 space-y-2">
            {q.options.map((opt) => {
              const selected = answers[q.id] === opt.id;
              return (
                <label
                  key={opt.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-md border px-3 py-2 text-sm transition ${
                    selected
                      ? "border-brand-500 bg-brand-50"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    name={`q-${q.id}`}
                    className="mt-1 h-4 w-4"
                    checked={selected}
                    onChange={() =>
                      setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))
                    }
                  />
                  <span>{opt.text}</span>
                </label>
              );
            })}
          </div>
          <div className="mt-6 flex items-center justify-between">
            <button
              type="button"
              className="btn-secondary"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            >
              Previous
            </button>
            {currentIdx < questions.length - 1 ? (
              <button
                type="button"
                className="btn-primary"
                onClick={() =>
                  setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))
                }
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary"
                disabled={submitting}
                onClick={() => submit(false)}
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Submit test"
                )}
              </button>
            )}
          </div>
          {error && (
            <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          )}
        </div>
        <aside className="card card-body">
          <p className="text-sm font-semibold text-slate-900">Question grid</p>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {questions.map((qq, idx) => {
              const answered = !!answers[qq.id];
              const active = idx === currentIdx;
              return (
                <button
                  key={qq.id}
                  className={`h-8 w-8 rounded text-xs font-medium ${
                    active
                      ? "bg-brand-600 text-white"
                      : answered
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                  onClick={() => setCurrentIdx(idx)}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
          <button
            className="btn-primary mt-4 w-full"
            disabled={submitting}
            onClick={() => submit(false)}
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Submit test"
            )}
          </button>
        </aside>
      </div>
    </div>
  );
}
