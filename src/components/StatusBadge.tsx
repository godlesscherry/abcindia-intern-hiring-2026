import {
  STATUS_COLORS,
  STATUS_LABELS,
  isStatus,
  type Status,
} from "@/lib/workflow";
import { cn } from "@/lib/utils";

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  if (!isStatus(status)) {
    return (
      <span className={cn("badge bg-slate-100 text-slate-600", className)}>
        {status}
      </span>
    );
  }
  const s = status as Status;
  return (
    <span className={cn("badge", STATUS_COLORS[s], className)}>
      {STATUS_LABELS[s]}
    </span>
  );
}
