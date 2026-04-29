"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { ROLES, EVALUATOR_ROLES } from "@/lib/workflow";

export function CreateUserForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"ADMIN" | "EVALUATOR">("EVALUATOR");
  const [evaluatorRole, setEvaluatorRole] = useState<
    "TECHNICAL" | "MANAGER" | "PANEL"
  >("TECHNICAL");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="btn-primary">
        Add user
      </button>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          password,
          role,
          evaluatorRole: role === ROLES.EVALUATOR ? evaluatorRole : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error ?? "Failed");
        return;
      }
      setFullName("");
      setEmail("");
      setPassword("");
      setOpen(false);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">Full name</label>
          <input
            className="input"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label">Email</label>
          <input
            type="email"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label">Password</label>
          <input
            type="password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />
        </div>
        <div>
          <label className="label">Role</label>
          <select
            className="input"
            value={role}
            onChange={(e) =>
              setRole(e.target.value as "ADMIN" | "EVALUATOR")
            }
          >
            <option value={ROLES.EVALUATOR}>Evaluator</option>
            <option value={ROLES.ADMIN}>Admin</option>
          </select>
        </div>
        {role === ROLES.EVALUATOR && (
          <div>
            <label className="label">Evaluator role</label>
            <select
              className="input"
              value={evaluatorRole}
              onChange={(e) =>
                setEvaluatorRole(
                  e.target.value as "TECHNICAL" | "MANAGER" | "PANEL"
                )
              }
            >
              <option value={EVALUATOR_ROLES.TECHNICAL}>Technical IC</option>
              <option value={EVALUATOR_ROLES.MANAGER}>Manager</option>
              <option value={EVALUATOR_ROLES.PANEL}>Final Panel</option>
            </select>
          </div>
        )}
      </div>
      {err && (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {err}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create user"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="btn-secondary"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
