// ----------------------------------------------------------------------------
// Roles & domain enums (encoded as string literals so SQLite stays happy).
// ----------------------------------------------------------------------------

export const ROLES = {
  ADMIN: "ADMIN",
  EVALUATOR: "EVALUATOR",
  CANDIDATE: "CANDIDATE",
} as const;
export type Role = (typeof ROLES)[keyof typeof ROLES];

export const EVALUATOR_ROLES = {
  TECHNICAL: "TECHNICAL",
  MANAGER: "MANAGER",
  PANEL: "PANEL",
} as const;
export type EvaluatorRole = (typeof EVALUATOR_ROLES)[keyof typeof EVALUATOR_ROLES];

export const QUESTION_CATEGORIES = {
  CSE_FUNDAMENTALS: "CSE_FUNDAMENTALS",
  AI_ML_BASICS: "AI_ML_BASICS",
  DSA: "DSA",
  BAR_RAISER: "BAR_RAISER",
} as const;
export type QuestionCategory =
  (typeof QUESTION_CATEGORIES)[keyof typeof QUESTION_CATEGORIES];

export const QUESTION_CATEGORY_LABELS: Record<QuestionCategory, string> = {
  CSE_FUNDAMENTALS: "CSE Fundamentals",
  AI_ML_BASICS: "AI/ML Basics",
  DSA: "DSA / Problem Solving",
  BAR_RAISER: "Bar Raiser",
};

export const DIFFICULTIES = {
  EASY: "EASY",
  MEDIUM: "MEDIUM",
  HARD: "HARD",
} as const;
export type Difficulty = (typeof DIFFICULTIES)[keyof typeof DIFFICULTIES];

export const ROUND2_RECOMMENDATIONS = {
  STRONG_HIRE: "STRONG_HIRE",
  HIRE: "HIRE",
  HOLD: "HOLD",
  NO_HIRE: "NO_HIRE",
} as const;
export type Round2Recommendation =
  (typeof ROUND2_RECOMMENDATIONS)[keyof typeof ROUND2_RECOMMENDATIONS];

export const FINAL_DECISIONS = {
  HIRE: "HIRE",
  HOLD: "HOLD",
  REJECT: "REJECT",
} as const;
export type FinalDecision =
  (typeof FINAL_DECISIONS)[keyof typeof FINAL_DECISIONS];

export const ROUND_TYPES = {
  ROUND_2: "ROUND_2",
  FINAL_PANEL: "FINAL_PANEL",
} as const;
export type RoundType = (typeof ROUND_TYPES)[keyof typeof ROUND_TYPES];

// ----------------------------------------------------------------------------
// Candidate workflow status — single source of truth.
// ----------------------------------------------------------------------------

export const STATUSES = {
  APPLIED: "APPLIED",
  ROUND_1_ASSIGNED: "ROUND_1_ASSIGNED",
  ROUND_1_COMPLETED: "ROUND_1_COMPLETED",
  ROUND_1_SHORTLISTED: "ROUND_1_SHORTLISTED",
  ROUND_2_SCHEDULED: "ROUND_2_SCHEDULED",
  ROUND_2_COMPLETED: "ROUND_2_COMPLETED",
  FINAL_PANEL_SCHEDULED: "FINAL_PANEL_SCHEDULED",
  FINAL_PANEL_COMPLETED: "FINAL_PANEL_COMPLETED",
  SELECTED: "SELECTED",
  REJECTED: "REJECTED",
  ON_HOLD: "ON_HOLD",
} as const;
export type Status = (typeof STATUSES)[keyof typeof STATUSES];

export const STATUS_LABELS: Record<Status, string> = {
  APPLIED: "Applied",
  ROUND_1_ASSIGNED: "Round 1 Assigned",
  ROUND_1_COMPLETED: "Round 1 Completed",
  ROUND_1_SHORTLISTED: "Round 1 Shortlisted",
  ROUND_2_SCHEDULED: "Round 2 Scheduled",
  ROUND_2_COMPLETED: "Round 2 Completed",
  FINAL_PANEL_SCHEDULED: "Final Panel Scheduled",
  FINAL_PANEL_COMPLETED: "Final Panel Completed",
  SELECTED: "Selected",
  REJECTED: "Rejected",
  ON_HOLD: "On Hold",
};

export const STATUS_COLORS: Record<Status, string> = {
  APPLIED: "bg-slate-100 text-slate-700 border-slate-200",
  ROUND_1_ASSIGNED: "bg-blue-50 text-blue-700 border-blue-200",
  ROUND_1_COMPLETED: "bg-blue-100 text-blue-800 border-blue-300",
  ROUND_1_SHORTLISTED: "bg-indigo-100 text-indigo-800 border-indigo-300",
  ROUND_2_SCHEDULED: "bg-violet-50 text-violet-700 border-violet-200",
  ROUND_2_COMPLETED: "bg-violet-100 text-violet-800 border-violet-300",
  FINAL_PANEL_SCHEDULED: "bg-amber-50 text-amber-700 border-amber-200",
  FINAL_PANEL_COMPLETED: "bg-amber-100 text-amber-800 border-amber-300",
  SELECTED: "bg-emerald-100 text-emerald-800 border-emerald-300",
  REJECTED: "bg-rose-100 text-rose-800 border-rose-300",
  ON_HOLD: "bg-yellow-100 text-yellow-800 border-yellow-300",
};

// Allowed transitions. Anything missing here is forbidden.
const TRANSITIONS: Record<Status, Status[]> = {
  APPLIED: [STATUSES.ROUND_1_ASSIGNED, STATUSES.REJECTED, STATUSES.ON_HOLD],
  ROUND_1_ASSIGNED: [
    STATUSES.ROUND_1_COMPLETED,
    STATUSES.REJECTED,
    STATUSES.ON_HOLD,
  ],
  ROUND_1_COMPLETED: [
    STATUSES.ROUND_1_SHORTLISTED,
    STATUSES.REJECTED,
    STATUSES.ON_HOLD,
  ],
  ROUND_1_SHORTLISTED: [
    STATUSES.ROUND_2_SCHEDULED,
    STATUSES.REJECTED,
    STATUSES.ON_HOLD,
  ],
  ROUND_2_SCHEDULED: [
    STATUSES.ROUND_2_COMPLETED,
    STATUSES.REJECTED,
    STATUSES.ON_HOLD,
  ],
  ROUND_2_COMPLETED: [
    STATUSES.FINAL_PANEL_SCHEDULED,
    STATUSES.REJECTED,
    STATUSES.ON_HOLD,
  ],
  FINAL_PANEL_SCHEDULED: [
    STATUSES.FINAL_PANEL_COMPLETED,
    STATUSES.REJECTED,
    STATUSES.ON_HOLD,
  ],
  FINAL_PANEL_COMPLETED: [
    STATUSES.SELECTED,
    STATUSES.REJECTED,
    STATUSES.ON_HOLD,
  ],
  SELECTED: [],
  REJECTED: [],
  ON_HOLD: [
    STATUSES.ROUND_1_ASSIGNED,
    STATUSES.ROUND_2_SCHEDULED,
    STATUSES.FINAL_PANEL_SCHEDULED,
    STATUSES.SELECTED,
    STATUSES.REJECTED,
  ],
};

export function canTransition(from: Status, to: Status): boolean {
  if (from === to) return false;
  return TRANSITIONS[from]?.includes(to) ?? false;
}

export function nextAllowed(from: Status): Status[] {
  return TRANSITIONS[from] ?? [];
}

export function isStatus(value: string): value is Status {
  return Object.values(STATUSES).includes(value as Status);
}
