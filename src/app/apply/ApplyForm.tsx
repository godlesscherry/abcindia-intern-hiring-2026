"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Upload } from "lucide-react";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

export function ApplyForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resumeName, setResumeName] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const form = e.currentTarget;
    const fd = new FormData(form);
    const resume = fd.get("resume");
    if (resume instanceof File && resume.size > MAX_FILE_BYTES) {
      setError("Resume must be smaller than 5 MB");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/candidates/apply", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Application failed");
        return;
      }
      router.push("/candidate?welcome=1");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-6" encType="multipart/form-data">
      <Section title="Account">
        <Field label="Full name" name="fullName" required />
        <Field label="Email" name="email" type="email" required />
        <Field
          label="Password"
          name="password"
          type="password"
          required
          hint="At least 8 characters"
          minLength={8}
        />
      </Section>

      <Section title="Contact & education">
        <Field label="Phone" name="phone" required />
        <Field label="College / University" name="college" required />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Degree" name="degree" required placeholder="B.Tech CSE" />
          <Field
            label="Graduation year"
            name="graduationYear"
            type="number"
            required
            min={1990}
            max={2100}
          />
        </div>
      </Section>

      <Section title="Profile links (optional)">
        <Field label="GitHub URL" name="githubUrl" type="url" placeholder="https://github.com/you" />
        <Field label="LinkedIn URL" name="linkedinUrl" type="url" />
        <Field label="Portfolio URL" name="portfolioUrl" type="url" />
      </Section>

      <Section title="Resume">
        <label className="label" htmlFor="resume">
          Resume (PDF, optional · max 5 MB)
        </label>
        <label
          htmlFor="resume"
          className="flex cursor-pointer items-center justify-between rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm hover:bg-slate-100"
        >
          <span className="flex items-center gap-2 text-slate-600">
            <Upload className="h-4 w-4" />
            {resumeName ?? "Click to upload your resume"}
          </span>
        </label>
        <input
          id="resume"
          name="resume"
          type="file"
          accept="application/pdf,.pdf,.doc,.docx"
          className="hidden"
          onChange={(e) => setResumeName(e.target.files?.[0]?.name ?? null)}
        />
      </Section>

      <Section title="About you">
        <TextArea
          label="Skills"
          name="skills"
          required
          placeholder="Comma-separated, e.g. Python, React, SQL, ML basics"
          rows={2}
        />
        <TextArea
          label="Projects"
          name="projects"
          required
          placeholder="Briefly describe 2–3 of your strongest projects."
          rows={4}
        />
        <TextArea
          label="Prior internship experience (optional)"
          name="priorExperience"
          rows={3}
        />
        <TextArea
          label="Why this internship?"
          name="whyInternship"
          required
          placeholder="What draws you to this internship and how does it fit your goals?"
          rows={4}
          minLength={20}
        />
      </Section>

      {error && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      <button type="submit" className="btn-primary w-full" disabled={loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit application"}
      </button>
    </form>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
        {title}
      </legend>
      <div className="space-y-4">{children}</div>
    </fieldset>
  );
}

function Field({
  label,
  hint,
  ...rest
}: {
  label: string;
  hint?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="label" htmlFor={rest.name}>
        {label}
      </label>
      <input id={rest.name} className="input" {...rest} />
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function TextArea({
  label,
  ...rest
}: { label: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div>
      <label className="label" htmlFor={rest.name}>
        {label}
      </label>
      <textarea id={rest.name} className="input" {...rest} />
    </div>
  );
}
