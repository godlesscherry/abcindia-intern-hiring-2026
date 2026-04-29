"use client";

interface Props {
  label: string;
  description?: string;
  rating: number;
  comment: string;
  onChange: (rating: number, comment: string) => void;
}

export function RubricRow({
  label,
  description,
  rating,
  comment,
  onChange,
}: Props) {
  return (
    <div className="rounded-md border border-slate-200 p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-900">{label}</p>
          {description && (
            <p className="text-xs text-slate-500">{description}</p>
          )}
        </div>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onChange(n, comment)}
              className={`flex h-8 w-8 items-center justify-center rounded-md border text-sm font-medium transition ${
                rating === n
                  ? "border-brand-600 bg-brand-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
      <textarea
        className="input mt-3"
        rows={2}
        placeholder="Optional comment"
        value={comment}
        onChange={(e) => onChange(rating, e.target.value)}
      />
    </div>
  );
}
