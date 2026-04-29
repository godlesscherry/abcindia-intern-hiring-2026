import { z } from "zod";
import {
  EVALUATOR_ROLES,
  FINAL_DECISIONS,
  QUESTION_CATEGORIES,
  ROLES,
  ROUND2_RECOMMENDATIONS,
  STATUSES,
} from "./workflow";

const trimmed = (min: number, max: number, name: string) =>
  z
    .string()
    .trim()
    .min(min, `${name} is required`)
    .max(max, `${name} is too long`);

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const candidateRegisterSchema = z.object({
  fullName: trimmed(2, 120, "Full name"),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  phone: trimmed(6, 32, "Phone"),
  college: trimmed(2, 200, "College/University"),
  degree: trimmed(2, 120, "Degree"),
  graduationYear: z
    .number({ message: "Graduation year is required" })
    .int()
    .min(1990)
    .max(2100),
  githubUrl: z.string().trim().url().or(z.literal("")).optional(),
  linkedinUrl: z.string().trim().url().or(z.literal("")).optional(),
  portfolioUrl: z.string().trim().url().or(z.literal("")).optional(),
  skills: trimmed(1, 1000, "Skills"),
  projects: trimmed(1, 4000, "Projects"),
  priorExperience: z.string().trim().max(4000).optional().default(""),
  whyInternship: trimmed(20, 4000, "Why this internship"),
});

export const candidateProfileUpdateSchema = candidateRegisterSchema.omit({
  password: true,
  email: true,
});

export const questionSetSchema = z.object({
  name: trimmed(2, 120, "Question set name"),
  description: z.string().trim().max(1000).optional().default(""),
  durationMin: z.number().int().min(1).max(180).default(20),
  isActive: z.boolean().default(true),
});

export const questionSchema = z.object({
  questionSetId: z.string().min(1),
  category: z.enum([
    QUESTION_CATEGORIES.CSE_FUNDAMENTALS,
    QUESTION_CATEGORIES.AI_ML_BASICS,
    QUESTION_CATEGORIES.DSA,
    QUESTION_CATEGORIES.BAR_RAISER,
  ]),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
  marks: z.number().int().min(1).max(20).default(1),
  text: trimmed(2, 4000, "Question text"),
  explanation: z.string().trim().max(4000).optional().default(""),
  options: z
    .array(
      z.object({
        text: trimmed(1, 1000, "Option text"),
        isCorrect: z.boolean().default(false),
      })
    )
    .min(2, "At least 2 options required")
    .max(8, "At most 8 options allowed"),
});

export const round2Schema = z.object({
  candidateId: z.string().min(1),
  evaluatorRole: z.enum([
    EVALUATOR_ROLES.TECHNICAL,
    EVALUATOR_ROLES.MANAGER,
    EVALUATOR_ROLES.PANEL,
  ]),
  dsaRating: z.number().int().min(1).max(5),
  dsaComment: z.string().trim().max(2000).optional().default(""),
  designThinkingRating: z.number().int().min(1).max(5),
  designThinkingComment: z.string().trim().max(2000).optional().default(""),
  resumeRating: z.number().int().min(1).max(5),
  resumeComment: z.string().trim().max(2000).optional().default(""),
  communicationRating: z.number().int().min(1).max(5),
  communicationComment: z.string().trim().max(2000).optional().default(""),
  ownershipRating: z.number().int().min(1).max(5),
  ownershipComment: z.string().trim().max(2000).optional().default(""),
  collaborationRating: z.number().int().min(1).max(5),
  collaborationComment: z.string().trim().max(2000).optional().default(""),
  learningMindsetRating: z.number().int().min(1).max(5),
  learningMindsetComment: z.string().trim().max(2000).optional().default(""),
  teamFitRating: z.number().int().min(1).max(5),
  teamFitComment: z.string().trim().max(2000).optional().default(""),
  recommendation: z.enum([
    ROUND2_RECOMMENDATIONS.STRONG_HIRE,
    ROUND2_RECOMMENDATIONS.HIRE,
    ROUND2_RECOMMENDATIONS.HOLD,
    ROUND2_RECOMMENDATIONS.NO_HIRE,
  ]),
  notes: z.string().trim().max(4000).optional().default(""),
});

export const finalPanelSchema = z.object({
  candidateId: z.string().min(1),
  companyAwarenessRating: z.number().int().min(1).max(5),
  companyAwarenessComment: z.string().trim().max(2000).optional().default(""),
  motivationRating: z.number().int().min(1).max(5),
  motivationComment: z.string().trim().max(2000).optional().default(""),
  brandAlignmentRating: z.number().int().min(1).max(5),
  brandAlignmentComment: z.string().trim().max(2000).optional().default(""),
  professionalismRating: z.number().int().min(1).max(5),
  professionalismComment: z.string().trim().max(2000).optional().default(""),
  communicationConfidenceRating: z.number().int().min(1).max(5),
  communicationConfidenceComment: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .default(""),
  finalSuitabilityRating: z.number().int().min(1).max(5),
  finalSuitabilityComment: z.string().trim().max(2000).optional().default(""),
  finalDecision: z.enum([
    FINAL_DECISIONS.HIRE,
    FINAL_DECISIONS.HOLD,
    FINAL_DECISIONS.REJECT,
  ]),
  notes: z.string().trim().max(4000).optional().default(""),
});

export const userCreateSchema = z.object({
  fullName: trimmed(2, 120, "Full name"),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(128),
  role: z.enum([ROLES.ADMIN, ROLES.EVALUATOR]),
  evaluatorRole: z
    .enum([
      EVALUATOR_ROLES.TECHNICAL,
      EVALUATOR_ROLES.MANAGER,
      EVALUATOR_ROLES.PANEL,
    ])
    .optional(),
});

export const configSchema = z.object({
  round1CutoffPct: z.number().int().min(0).max(100),
  shortlistTopN: z.number().int().min(1).max(100),
});

export const statusUpdateSchema = z.object({
  toStatus: z.enum([
    STATUSES.APPLIED,
    STATUSES.ROUND_1_ASSIGNED,
    STATUSES.ROUND_1_COMPLETED,
    STATUSES.ROUND_1_SHORTLISTED,
    STATUSES.ROUND_2_SCHEDULED,
    STATUSES.ROUND_2_COMPLETED,
    STATUSES.FINAL_PANEL_SCHEDULED,
    STATUSES.FINAL_PANEL_COMPLETED,
    STATUSES.SELECTED,
    STATUSES.REJECTED,
    STATUSES.ON_HOLD,
  ]),
  note: z.string().trim().max(2000).optional().default(""),
});
