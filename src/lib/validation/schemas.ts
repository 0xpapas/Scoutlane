import { z } from "zod";
import { SECTORS, SENIORITY, WORK_MODES } from "@/lib/domain/sectors";

const trimmed = (min: number, max: number) =>
  z.string({ error: "Required" })
    .trim()
    .min(min, min <= 1 ? "Required" : `Enter at least ${min} characters`)
    .max(max, `Keep this under ${max} characters`);
const optionalUrl = z.union([z.literal(""), z.url({ protocol: /^https$/, error: "Enter a full https:// link" })]).optional();

/** Employer creating or editing a bounty draft. Amounts arrive in whole dollars. */
export const bountyDraftSchema = z
  .object({
    title: trimmed(4, 140),
    sector: z.enum(SECTORS),
    seniority: z.enum(SENIORITY),
    workMode: z.enum(WORK_MODES),
    locations: z.array(trimmed(2, 80)).max(10).default([]),
    summary: trimmed(20, 600),
    description: trimmed(50, 20_000),
    mustHave: z.array(trimmed(2, 200)).min(1, "Add at least one requirement").max(15),
    niceToHave: z.array(trimmed(2, 200)).max(15).default([]),
    skills: z.array(trimmed(1, 40)).max(20).default([]),
    salaryMin: z.number().int().nonnegative().optional(),
    salaryMax: z.number().int().nonnegative().optional(),
    bountyAmount: z.number({ error: "Enter an amount" }).int().min(2_000, "Minimum bounty is $2,000").max(500_000, "Maximum bounty is $500,000"),
    guaranteeDays: z.number().int().min(0).max(365).default(90),
    openings: z.number().int().min(1).max(50).default(1),
  })
  .refine((v) => v.salaryMin === undefined || v.salaryMax === undefined || v.salaryMax >= v.salaryMin, {
    message: "Maximum salary must be at least the minimum",
    path: ["salaryMax"],
  });
export type BountyDraftInput = z.infer<typeof bountyDraftSchema>;

/** Scout submitting a candidate. Consent attestation is mandatory. */
export const candidateSubmissionSchema = z.object({
  bountyId: z.uuid(),
  fullName: trimmed(2, 160),
  email: z.email({ error: "Enter a valid email address" }).trim().toLowerCase(),
  phone: z.string().trim().max(32).optional(),
  linkedinUrl: optionalUrl,
  githubUrl: optionalUrl,
  currentTitle: trimmed(2, 140),
  currentCompany: z.string().trim().max(140).optional(),
  location: trimmed(2, 120),
  yearsExperience: z.number({ error: "Enter a number" }).int().min(0, "Enter 0 or more").max(60),
  pitch: trimmed(40, 4_000),
  relationship: z.enum(["worked_together", "professional_network", "sourced", "referral"], { error: "Choose one" }),
  consentAttested: z.literal(true, { error: "You must confirm the candidate agreed to be submitted" }),
});
export type CandidateSubmissionInput = z.infer<typeof candidateSubmissionSchema>;

export const transitionSchema = z.object({
  submissionId: z.uuid(),
  to: z.enum([
    "under_review", "accepted_for_screening", "interviewing", "final_interview", "offer_extended",
    "offer_accepted", "hired", "guarantee_period", "bounty_payable", "bounty_paid", "rejected", "withdrawn",
  ]),
  note: z.string().trim().max(2_000).optional(),
  startDate: z.iso.date().optional(),
});
