"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { ROUND_TYPES } from "@/lib/workflow";

interface Evaluator {
  id: string;
  fullName: string;
  evaluatorRole: string;
}

interface Props {
  candidateId: string;
  currentStatus: string;
  allowedStatuses: { value: string; label: string }[];
  questionSets: { value: string; label: string }[];
  currentAssignmentId: string | null;
  currentSetId: string | null;
  evaluators: Evaluator[];
  round2AssignedIds: string[];
  finalAssignedIds: string[];
}

export function CandidateActions(props: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<"status" | "round1" | "evaluators">("status");

  return (
    <div>
      <div className="flex gap-1 rounded-md bg-slate-100 p-1 text-xs">
        <TabButton active={tab === "status"} onClick={() => setTab("status")}>
          Status
        </TabButton>
        <TabButton active={tab === "round1"} onClick={() => setTab("round1")}>
          Round 1
        </TabButton>
        <TabButton
          active={tab === "evaluators"}
          onClick={() => setTab("evaluators")}
        >
          Evaluators
        </TabButton>
      </div>
      <div className="mt-4">
        {tab === "status" && <StatusTab {...props} router={router} />}
        {tab === "round1" && <Round1Tab {...props} router={router} />}
        {tab === "evaluators" && <EvaluatorsTab {...props} router={router} />}
      </div>
    </div>
  );
}

function TabButton({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 rounded-md px-2 py-1 font-medium transition ${
        active ? "bg-white text-slate-900 shadow" : "text-slate-600"
      }`}
    >
      {children}
    </button>
  );
}

function StatusTab({
  candidateId,
  allowedStatuses,
  router,
}: Props & { router: ReturnType<typeof useRouter> }) {
  const [toStatus, setToStatus] = useState(allowedStatuses[0]?.value ?? "");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    if (!toStatus) return;
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch(`/api/admin/candidates/${candidateId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toStatus, note }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error ?? "Failed");
        return;
      }
      router.refresh();
    } catch {
      setErr("Network error");
    } finally {
      setLoading(false);
    }
  }

  if (allowedStatuses.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        No further status transitions are allowed from the current status.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div>
        <label className="label">Move to status</label>
        <select
          className="input"
          value={toStatus}
          onChange={(e) => setToStatus(e.target.value)}
        >
          {allowedStatuses.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Note (optional)</label>
        <textarea
          className="input"
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      {err && (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {err}
        </p>
      )}
      <button onClick={submit} className="btn-primary w-full" disabled={loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Update status"}
      </button>
    </div>
  );
}

function Round1Tab({
  candidateId,
  questionSets,
  currentAssignmentId,
  currentSetId,
  router,
}: Props & { router: ReturnType<typeof useRouter> }) {
  const [setId, setSetId] = useState(currentSetId ?? questionSets[0]?.value ?? "");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function assign() {
    if (!setId) return;
    setLoading(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch(
        `/api/admin/candidates/${candidateId}/assign-test`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ questionSetId: setId }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error ?? "Failed");
        return;
      }
      setMsg("Test assigned. Candidate moved to Round 1 Assigned.");
      router.refresh();
    } catch {
      setErr("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <label className="label">Question set</label>
        <select
          className="input"
          value={setId}
          onChange={(e) => setSetId(e.target.value)}
          disabled={questionSets.length === 0}
        >
          {questionSets.length === 0 ? (
            <option value="">No active sets</option>
          ) : (
            questionSets.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))
          )}
        </select>
        {currentAssignmentId && (
          <p className="mt-1 text-xs text-slate-500">
            Already assigned. Re-assigning will reset answers if not yet
            submitted.
          </p>
        )}
      </div>
      {err && (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {err}
        </p>
      )}
      {msg && (
        <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {msg}
        </p>
      )}
      <button
        onClick={assign}
        className="btn-primary w-full"
        disabled={loading || !setId}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          "Assign Round 1 test"
        )}
      </button>
    </div>
  );
}

function EvaluatorsTab({
  candidateId,
  evaluators,
  round2AssignedIds,
  finalAssignedIds,
  router,
}: Props & { router: ReturnType<typeof useRouter> }) {
  return (
    <div className="space-y-4">
      <EvaluatorList
        title="Round 2 evaluators"
        candidateId={candidateId}
        round={ROUND_TYPES.ROUND_2}
        evaluators={evaluators}
        assignedIds={round2AssignedIds}
        router={router}
      />
      <EvaluatorList
        title="Final panel evaluators"
        candidateId={candidateId}
        round={ROUND_TYPES.FINAL_PANEL}
        evaluators={evaluators}
        assignedIds={finalAssignedIds}
        router={router}
      />
    </div>
  );
}

function EvaluatorList({
  title,
  candidateId,
  round,
  evaluators,
  assignedIds,
  router,
}: {
  title: string;
  candidateId: string;
  round: string;
  evaluators: Evaluator[];
  assignedIds: string[];
  router: ReturnType<typeof useRouter>;
}) {
  const [pending, setPending] = useState<string | null>(null);

  async function toggle(evaluatorId: string) {
    setPending(evaluatorId);
    try {
      const isAssigned = assignedIds.includes(evaluatorId);
      const url = `/api/admin/candidates/${candidateId}/evaluators`;
      const res = await fetch(url, {
        method: isAssigned ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ evaluatorId, round }),
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed");
        return;
      }
      router.refresh();
    } finally {
      setPending(null);
    }
  }

  return (
    <div>
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
        {title}
      </p>
      {evaluators.length === 0 ? (
        <p className="text-sm text-slate-500">
          No evaluators yet. Create some in Users.
        </p>
      ) : (
        <ul className="space-y-1">
          {evaluators.map((e) => {
            const assigned = assignedIds.includes(e.id);
            return (
              <li
                key={e.id}
                className="flex items-center justify-between rounded-md border border-slate-100 px-2 py-1.5 text-sm"
              >
                <div>
                  <p className="font-medium text-slate-900">{e.fullName}</p>
                  <p className="text-xs text-slate-500">{e.evaluatorRole}</p>
                </div>
                <button
                  onClick={() => toggle(e.id)}
                  disabled={pending === e.id}
                  className={
                    assigned ? "btn-ghost text-rose-600" : "btn-secondary"
                  }
                >
                  {pending === e.id ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : assigned ? (
                    "Remove"
                  ) : (
                    "Assign"
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
