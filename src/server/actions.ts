"use server";
/**
 * Server Actions: every change a user can make. Each one validates input with
 * zod on the server, works out who is acting, and applies the domain rules.
 *
 * DEMO IDENTITY: until sign-in exists (Milestone 2), the Scout area acts as the
 * demo Scout, the Company area as the demo company and the Admin area as an
 * admin. `actorFor()` is the single place that changes to read the session.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { DEMO } from "@/data/fixtures";
import type { Actor } from "@/lib/domain/introduction-status";
import {
  campaignSchema, consentResponseSchema, dealStageSchema, exclusionSchema, introductionSchema,
  reportSchema, transitionSchema,
} from "@/lib/validation/schemas";
import * as store from "./demo-store";

export type ActionResult = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> };

type Area = "scout" | "company" | "admin";

/** Who is acting, and may they touch this introduction? Replace with the session in M2. */
function actorFor(area: Area, introductionId?: string): { actor: Actor; name: string } {
  const s = store.state();
  const i = introductionId ? s.introductions.find((x) => x.id === introductionId) : undefined;
  if (introductionId && !i) throw new store.DomainError("Introduction not found.");
  if (area === "scout") {
    if (i && i.scoutId !== DEMO.scoutId) throw new store.DomainError("Not your introduction.");
    return { actor: "scout", name: s.scouts.find((x) => x.id === DEMO.scoutId)!.name };
  }
  if (area === "company") {
    if (i && i.orgId !== DEMO.orgId) throw new store.DomainError("Not your company's introduction.");
    return { actor: "company", name: DEMO.companyUserName };
  }
  return { actor: "admin", name: DEMO.adminName };
}

const area = z.enum(["scout", "company", "admin"]);

function fieldErrors(e: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of e.issues) {
    const key = issue.path.join(".");
    out[key] ??= issue.message;
  }
  return out;
}

async function run(fn: () => void | Promise<void>): Promise<ActionResult> {
  // The demo store has no sign-in: never let it accept changes on a hosted deployment.
  if (process.env.VERCEL) return { error: "Demo actions are disabled on hosted deployments." };
  try {
    await fn();
  } catch (e) {
    if (e instanceof store.DomainError) return { error: e.message };
    if (e instanceof z.ZodError) return { error: "Please check the highlighted fields.", fieldErrors: fieldErrors(e) };
    throw e;
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : undefined;
};
const num = (fd: FormData, k: string) => {
  const v = str(fd, k)?.replace(/[$,\s]/g, "");
  return v ? Number(v) : undefined;
};
const lines = (fd: FormData, k: string) => (str(fd, k) ?? "").split("\n").map((x) => x.trim()).filter(Boolean);

// -----------------------------------------------------------------------------
// Introductions
// -----------------------------------------------------------------------------
export async function proposeIntroductionAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = introductionSchema.safeParse({
    campaignId: str(fd, "campaignId"),
    fullName: str(fd, "fullName"), email: str(fd, "email"), phone: str(fd, "phone") || undefined,
    linkedinUrl: str(fd, "linkedinUrl") ?? "", title: str(fd, "title"), companyName: str(fd, "companyName"),
    companyDomain: str(fd, "companyDomain") ?? "", companySize: str(fd, "companySize") || undefined,
    industry: str(fd, "industry") || undefined, relationship: str(fd, "relationship") || undefined,
    relationshipYears: num(fd, "relationshipYears"), relationshipContext: str(fd, "relationshipContext"),
    relevanceNote: str(fd, "relevanceNote"), hasConflict: fd.get("hasConflict") === "on",
    conflictDetails: str(fd, "conflictDetails") || undefined,
    attestRelationship: fd.get("attestRelationship") === "on", attestPermission: fd.get("attestPermission") === "on",
    attestPolicy: fd.get("attestPolicy") === "on",
  });
  if (!parsed.success) return { error: "Please check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  let id = "";
  const res = await run(() => {
    id = store.proposeIntroduction(DEMO.scoutId, parsed.data).id;
  });
  if (res.error) return res;
  redirect(`/scout/introductions/${id}?new=1`);
}

export async function transitionAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return run(() => {
    const t = transitionSchema.parse({
      introductionId: str(fd, "introductionId"), to: str(fd, "to"),
      note: str(fd, "note") || undefined, meetingAt: str(fd, "meetingAt") || undefined,
    });
    const who = actorFor(area.parse(str(fd, "area")), t.introductionId);
    store.transitionIntroduction(t.introductionId, t.to, who.actor, who.name, { note: t.note, meetingAt: t.meetingAt });
  });
}

export async function dealStageAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return run(() => {
    const t = dealStageSchema.parse({ introductionId: str(fd, "introductionId"), to: str(fd, "to") });
    const who = actorFor(area.parse(str(fd, "area")), t.introductionId);
    store.setDealStage(t.introductionId, t.to, who.actor, who.name);
  });
}

export async function settleDealBonusAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return run(() => {
    const t = z.object({ introductionId: z.string().min(1), to: z.enum(["approved", "paid", "void"]) })
      .parse({ introductionId: str(fd, "introductionId"), to: str(fd, "to") });
    store.settleDealBonus(t.introductionId, t.to, actorFor("admin").name);
  });
}

/** The prospect's response on their confirmation page. In M2 the link carries a signed token. */
export async function consentAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return run(() => {
    const t = consentResponseSchema.parse({
      introductionId: str(fd, "introductionId"),
      accept: str(fd, "decision") === "accept",
      relationshipConfirmed: fd.get("relationshipConfirmed") === "on",
    });
    if (t.accept && !t.relationshipConfirmed) {
      throw new store.DomainError("Please confirm how you know them, or decline if you don't recognise the relationship.");
    }
    store.recordConsent(t.introductionId, t.accept, t.relationshipConfirmed);
  });
}

export async function reportAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return run(() => {
    const r = reportSchema.parse({
      introductionId: str(fd, "introductionId") || undefined, kind: str(fd, "kind"), description: str(fd, "description"),
    });
    const who = actorFor(area.parse(str(fd, "area")), r.introductionId);
    store.fileReport(who.name, r);
  });
}

// -----------------------------------------------------------------------------
// Campaigns
// -----------------------------------------------------------------------------
export async function createCampaignAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = campaignSchema.safeParse({
    title: str(fd, "title"), summary: str(fd, "summary"), productOverview: str(fd, "productOverview"),
    campaignType: str(fd, "campaignType"),
    targetIndustries: fd.getAll("targetIndustries"), targetCompanySizes: fd.getAll("targetCompanySizes"),
    targetRegions: fd.getAll("targetRegions"), targetPersonas: fd.getAll("targetPersonas"),
    targetTitles: lines(fd, "targetTitles"), targetAccounts: lines(fd, "targetAccounts"),
    qualificationCriteria: lines(fd, "qualificationCriteria"), disqualificationCriteria: lines(fd, "disqualificationCriteria"),
    meetingBounty: num(fd, "meetingBounty"), dealBonus: num(fd, "dealBonus") || undefined,
    maxIntroductions: num(fd, "maxIntroductions"), budget: num(fd, "budget"), expiresOn: str(fd, "expiresOn"),
  });
  if (!parsed.success) return { error: "Please check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  if (new Date(parsed.data.expiresOn) <= new Date()) return { error: "Please check the highlighted fields.", fieldErrors: { expiresOn: "Choose a future date" } };
  const res = await run(() => {
    store.createCampaign(DEMO.orgId, parsed.data, str(fd, "intent") === "submit", DEMO.companyUserName);
  });
  if (res.error) return res;
  redirect("/company/campaigns?created=1");
}

export async function campaignStatusAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return run(() => {
    const t = z.object({ id: z.string().min(1), to: z.enum(["draft", "pending_review", "active", "paused", "closed"]) })
      .parse({ id: str(fd, "id"), to: str(fd, "to") });
    const c = store.state().campaigns.find((x) => x.id === t.id);
    if (!c || c.orgId !== DEMO.orgId) throw new store.DomainError("Campaign not found.");
    store.setCampaignStatus(t.id, t.to, DEMO.companyUserName);
  });
}

export async function reviewCampaignAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return run(() => {
    const t = z.object({ id: z.string().min(1), approve: z.boolean(), note: z.string().trim().max(2000).optional() })
      .parse({ id: str(fd, "id"), approve: str(fd, "decision") === "approve", note: str(fd, "note") || undefined });
    store.reviewCampaign(t.id, t.approve, t.note, DEMO.adminName);
  });
}

export async function toggleSaveAction(campaignId: string): Promise<void> {
  store.toggleSaved(DEMO.scoutId, z.string().min(1).max(64).parse(campaignId));
  revalidatePath("/", "layout");
}

// -----------------------------------------------------------------------------
// Company settings
// -----------------------------------------------------------------------------
export async function addExclusionAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return run(() => {
    const e = exclusionSchema.parse({ domain: str(fd, "domain") ?? "", kind: str(fd, "kind") });
    store.addExclusion(DEMO.orgId, { ...e, note: str(fd, "note")?.slice(0, 200) || undefined }, DEMO.companyUserName);
  });
}

export async function removeExclusionAction(domain: string): Promise<void> {
  store.removeExclusion(DEMO.orgId, z.string().min(1).max(253).parse(domain), DEMO.companyUserName);
  revalidatePath("/", "layout");
}

// -----------------------------------------------------------------------------
// Admin
// -----------------------------------------------------------------------------
export async function verificationAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return run(() => {
    const t = z.object({
      entity: z.enum(["scout", "organization"]), id: z.string().min(1), status: z.enum(["verified", "rejected", "suspended"]),
    }).parse({ entity: str(fd, "entity"), id: str(fd, "id"), status: str(fd, "status") });
    store.setVerification(t.entity, t.id, t.status, DEMO.adminName);
  });
}

export async function disputeStatusAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return run(() => {
    const t = z.object({ id: z.string().min(1), status: z.enum(["under_review", "resolved", "dismissed"]) })
      .parse({ id: str(fd, "id"), status: str(fd, "status") });
    store.setDisputeStatus(t.id, t.status, DEMO.adminName);
  });
}

export async function riskFlagAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return run(() => {
    const t = z.object({ id: z.string().min(1), status: z.enum(["reviewed", "dismissed"]) })
      .parse({ id: str(fd, "id"), status: str(fd, "status") });
    store.setRiskFlagStatus(t.id, t.status, DEMO.adminName);
  });
}

export async function markNotificationsReadAction(audience: "scout" | "company"): Promise<void> {
  store.markNotificationsRead(z.enum(["scout", "company"]).parse(audience));
  revalidatePath("/", "layout");
}

export async function resetDemoAction(): Promise<void> {
  store.resetDemo();
  revalidatePath("/", "layout");
}
