/**
 * Input validation. Used on the client for instant feedback AND again on the
 * server for every action (never trust the browser).
 */
import { z } from "zod";
import { normalizeDomain } from "@/lib/domain/attribution";
import { COMPANY_SIZES, INDUSTRIES, PERSONAS, REGIONS, RELATIONSHIPS } from "@/lib/domain/industries";
import { DEAL_STAGES, INTRODUCTION_STATUSES } from "@/lib/domain/introduction-status";

const keys = <T extends Record<string, string>>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

const trimmed = (min: number, max: number) =>
  z.string({ error: "Required" })
    .trim()
    .min(min, min <= 1 ? "Required" : `Enter at least ${min} characters`)
    .max(max, `Keep this under ${max} characters`);
const optionalUrl = z.union([z.literal(""), z.url({ protocol: /^https$/, error: "Enter a full https:// link" })]).optional();
/** Demo ids are short strings; database ids are UUIDs. Both pass. */
const id = z.string().trim().min(1).max(64).regex(/^[A-Za-z0-9-]+$/, "Invalid id");
const lines = (max: number, itemMax = 200) => z.array(trimmed(2, itemMax)).max(max, `Up to ${max} items`);
const domain = z.string().trim().refine((v) => normalizeDomain(v) !== null, "Enter a domain like acme.com").transform((v) => normalizeDomain(v)!);
const mustAgree = (msg: string) => z.literal(true, { error: msg });

/** A company creating a campaign. Amounts arrive in whole dollars. */
export const campaignSchema = z
  .object({
    title: trimmed(4, 140),
    summary: trimmed(20, 600),
    productOverview: trimmed(40, 8_000),
    campaignType: z.enum(["icp", "account_list"]),
    targetIndustries: z.array(z.enum(keys(INDUSTRIES))).min(1, "Choose at least one industry"),
    targetCompanySizes: z.array(z.enum(keys(COMPANY_SIZES))).min(1, "Choose at least one company size"),
    targetRegions: z.array(z.enum(keys(REGIONS))).min(1, "Choose at least one market"),
    targetPersonas: z.array(z.enum(keys(PERSONAS))).default([]),
    targetTitles: lines(20, 120).min(1, "Add at least one decision-maker title"),
    targetAccounts: lines(200, 160).default([]),
    qualificationCriteria: lines(15).min(1, "Add at least one qualification requirement"),
    disqualificationCriteria: lines(15).default([]),
    meetingBounty: z.number({ error: "Enter an amount" }).int().min(100, "Minimum is $100").max(25_000, "Maximum is $25,000"),
    dealBonus: z.number().int().min(500, "Minimum bonus is $500").max(250_000).optional(),
    maxIntroductions: z.number({ error: "Enter a number" }).int().min(1).max(1_000),
    budget: z.number({ error: "Enter an amount" }).int().min(100).max(5_000_000),
    expiresOn: z.iso.date({ error: "Choose a date" }),
  })
  .refine((v) => v.budget >= v.meetingBounty, { message: "Budget must cover at least one meeting", path: ["budget"] })
  .refine((v) => v.campaignType === "icp" || v.targetAccounts.length > 0, {
    message: "Add the accounts you want to reach", path: ["targetAccounts"],
  });
export type CampaignInput = z.infer<typeof campaignSchema>;

/**
 * A Scout proposing an introduction. Three attestations are mandatory: a real
 * relationship, the prospect's permission to be proposed, and that the reward
 * is allowed by the Scout's employer and will be disclosed.
 */
export const introductionSchema = z
  .object({
    campaignId: id,
    fullName: trimmed(2, 160),
    email: z.email({ error: "Enter a valid email address" }).trim().toLowerCase(),
    phone: z.string().trim().max(32).optional(),
    linkedinUrl: optionalUrl,
    title: trimmed(2, 160),
    companyName: trimmed(1, 160),
    companyDomain: domain,
    companySize: z.enum(keys(COMPANY_SIZES), { error: "Choose a size" }),
    industry: z.enum(keys(INDUSTRIES), { error: "Choose an industry" }),
    relationship: z.enum(keys(RELATIONSHIPS), { error: "Choose how you know them" }),
    relationshipYears: z.number({ error: "Enter a number" }).int().min(0).max(60),
    relationshipContext: trimmed(40, 2_000),
    relevanceNote: trimmed(40, 4_000),
    hasConflict: z.boolean(),
    conflictDetails: z.string().trim().max(2_000).optional(),
    attestRelationship: mustAgree("Confirm you personally know this person"),
    attestPermission: mustAgree("Confirm they agreed to hear about this introduction"),
    attestPolicy: mustAgree("Confirm the reward is allowed by your employer and will be disclosed"),
  })
  .refine((v) => !v.hasConflict || (v.conflictDetails?.length ?? 0) >= 10, {
    message: "Describe the conflict (at least 10 characters)", path: ["conflictDetails"],
  });
export type IntroductionInput = z.infer<typeof introductionSchema>;

export const transitionSchema = z.object({
  introductionId: id,
  to: z.enum(INTRODUCTION_STATUSES),
  note: z.string().trim().max(2_000).optional(),
  meetingAt: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, "Choose a date and time").optional(),
});

export const dealStageSchema = z.object({
  introductionId: id,
  to: z.enum(DEAL_STAGES),
  note: z.string().trim().max(2_000).optional(),
});

export const consentResponseSchema = z.object({
  introductionId: id,
  accept: z.boolean(),
  relationshipConfirmed: z.boolean(),
});

export const reportSchema = z.object({
  introductionId: id.optional(),
  kind: z.enum(["attribution", "duplicate", "qualification", "no_show", "payment", "conduct", "fraud", "other"]),
  description: trimmed(20, 8_000),
});

export const exclusionSchema = z.object({
  domain,
  kind: z.enum(["customer", "open_opportunity", "do_not_contact"]),
});
