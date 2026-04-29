"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

interface InitialValues {
  fullName: string;
  phone: string;
  college: string;
  degree: string;
  graduationYear: number;
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
  skills: string;
  projects: string;
  priorExperience: string;
  whyInternship: string;
}

export function ProfileForm({ initial }: { initial: InitialValues }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [v, setV] = useState(initial);

  function update<K extends keyof InitialValues>(key: K, val: InitialValues[K]) {
    setV((prev) => ({ ...prev, [key]: val }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const res = await fetch("/api/candidates/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(v),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Update failed");
        return;
      }
      setSuccess("Profile updated");
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div>
        <label className="label">Full name</label>
        <input
          className="input"
          value={v.fullName}
          onChange={(e) => update("fullName", e.target.value)}
          required
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Phone</label>
          <input
            className="input"
            value={v.phone}
            onChange={(e) => update("phone", e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label">Graduation year</label>
          <input
            className="input"
            type="number"
            value={v.graduationYear}
            onChange={(e) => update("graduationYear", Number(e.target.value))}
            required
          />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">College</label>
          <input
            className="input"
            value={v.college}
            onChange={(e) => update("college", e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label">Degree</label>
          <input
            className="input"
            value={v.degree}
            onChange={(e) => update("degree", e.target.value)}
            required
          />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label">GitHub</label>
          <input
            className="input"
            value={v.githubUrl}
            onChange={(e) => update("githubUrl", e.target.value)}
          />
        </div>
        <div>
          <label className="label">LinkedIn</label>
          <input
            className="input"
            value={v.linkedinUrl}
            onChange={(e) => update("linkedinUrl", e.target.value)}
          />
        </div>
        <div>
          <label className="label">Portfolio</label>
          <input
            className="input"
            value={v.portfolioUrl}
            onChange={(e) => update("portfolioUrl", e.target.value)}
          />
        </div>
      </div>
      <div>
        <label className="label">Skills</label>
        <textarea
          className="input"
          rows={2}
          value={v.skills}
          onChange={(e) => update("skills", e.target.value)}
          required
        />
      </div>
      <div>
        <label className="label">Projects</label>
        <textarea
          className="input"
          rows={4}
          value={v.projects}
          onChange={(e) => update("projects", e.target.value)}
          required
        />
      </div>
      <div>
        <label className="label">Prior experience (optional)</label>
        <textarea
          className="input"
          rows={3}
          value={v.priorExperience}
          onChange={(e) => update("priorExperience", e.target.value)}
        />
      </div>
      <div>
        <label className="label">Why this internship?</label>
        <textarea
          className="input"
          rows={4}
          value={v.whyInternship}
          onChange={(e) => update("whyInternship", e.target.value)}
          required
        />
      </div>

      {error && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {success}
        </div>
      )}
      <button type="submit" className="btn-primary" disabled={loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save changes"}
      </button>
    </form>
  );
}
