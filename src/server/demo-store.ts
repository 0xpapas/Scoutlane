import "server-only";
/**
 * DEMO STORE — an in-memory copy of the fictional fixtures that the app can
 * change, so the full marketplace journey is clickable before Supabase is
 * connected. It applies the SAME rules as the database (from src/lib/domain),
 * and resets whenever the server restarts.
 *
 * Milestone 2 replaces every function here with a call to the matching SQL
 * function (transition_introduction, record_prospect_consent, ...). Nothing
 * outside src/server imports this file.
 */
import * as seed from "@/data/fixtures";
import type {
  Campaign, Dispute, Exclusion, Introduction, LedgerLine, Notification, Prospect,
} from "@/data/fixtures";
import {
  isExcludedAccount, normalizeDomain, ownershipExpiry, prospectIdentifiers, resolveAttribution,
} from "@/lib/domain/attribution";
import { capacity, isAcceptingIntroductions, type CampaignStatus } from "@/lib/domain/campaign";
import {
  canTransition, nextDealStages, requiresNote, STATUS_LABEL,
  type Actor, type DealStage, type IntroductionStatus,
} from "@/lib/domain/introduction-status";
import type { CampaignInput, IntroductionInput } from "@/lib/validation/schemas";

/** A rule was broken. The message is safe to show to the user. */
export class DomainError extends Error {}

function fresh() {
  return structuredClone({
    organizations: seed.organizations,
    members: seed.members,
    exclusions: seed.exclusions,
    scouts: seed.scouts,
    campaigns: seed.campaigns,
    prospects: seed.prospects,
    introductions: seed.introductions,
    ledger: seed.ledger,
    disputes: seed.disputes,
    riskFlags: seed.riskFlags,
    auditLog: seed.auditLog,
    notifications: seed.notifications,
    savedCampaigns: seed.savedCampaigns,
    seq: 1000,
  });
}
export type DemoState = ReturnType<typeof fresh>;

const g = globalThis as unknown as { __scoutlaneDemo?: DemoState };
export function state(): DemoState {
  return (g.__scoutlaneDemo ??= fresh());
}
export function resetDemo() {
  g.__scoutlaneDemo = fresh();
}

const nextId = (prefix: string) => `${prefix}-${++state().seq}`;
const nowIso = () => new Date().toISOString();

function audit(actor: string, action: string, entity: string, detail?: string) {
  state().auditLog.unshift({ id: nextId("a"), at: nowIso(), actor, action, entity, detail });
}
function notify(audience: Notification["audience"], title: string, body: string, href: string) {
  state().notifications.unshift({ id: nextId("n"), audience, at: nowIso(), title, body, href, read: false });
}

const campaignOf = (i: Introduction) => state().campaigns.find((c) => c.id === i.campaignId)!;
const scoutName = (id: string) => state().scouts.find((s) => s.id === id)?.name ?? "A Scout";
const intro = (id: string) => {
  const i = state().introductions.find((x) => x.id === id);
  if (!i) throw new DomainError("Introduction not found.");
  return i;
};
const statusesFor = (campaignId: string, except?: string) =>
  state().introductions.filter((i) => i.campaignId === campaignId && i.id !== except).map((i) => i.status);

function bumpReputation(scoutId: string, points: number) {
  const s = state().scouts.find((x) => x.id === scoutId);
  if (s) s.reputation += points;
}

/** Re-derive ledger lines from the introduction's state; deal-bonus settlement is kept. */
function syncLedger(i: Introduction) {
  const s = state();
  const derived = seed.ledgerFor(i, campaignOf(i));
  for (const line of derived) {
    const existing = s.ledger.find((l) => l.id === line.id);
    if (!existing) s.ledger.push(line);
    else if (line.kind === "meeting") existing.status = line.status;
  }
}

// -----------------------------------------------------------------------------
// Introductions
// -----------------------------------------------------------------------------
export function proposeIntroduction(scoutId: string, input: IntroductionInput): Introduction {
  const s = state();
  const scout = s.scouts.find((x) => x.id === scoutId);
  if (!scout || scout.verification !== "verified") throw new DomainError("Only verified Scouts can propose introductions.");
  const c = s.campaigns.find((x) => x.id === input.campaignId);
  if (!c) throw new DomainError("Campaign not found.");
  const cap = capacity(c, statusesFor(c.id));
  if (!isAcceptingIntroductions(c, cap)) throw new DomainError("This campaign isn't accepting introductions right now.");
  const active = s.introductions.filter((i) => i.campaignId === c.id && i.scoutId === scoutId &&
    !["rejected", "duplicate", "withdrawn", "reward_paid", "no_show"].includes(i.status)).length;
  if (active >= c.maxActivePerScout) throw new DomainError(`You can have at most ${c.maxActivePerScout} active introductions on one campaign.`);

  const ids = prospectIdentifiers(input).map((x) => x.value);
  const prior = s.introductions.map((i) => {
    const p = s.prospects.find((x) => x.id === i.prospectId)!;
    return {
      id: i.id, scoutId: i.scoutId, orgId: i.orgId, status: i.status,
      identifiers: prospectIdentifiers(p).map((x) => x.value),
      proposedAt: new Date(i.proposedAt), ownershipExpiresAt: new Date(i.ownershipExpiresAt),
    };
  });
  const attribution = resolveAttribution({ scoutId, orgId: c.orgId, identifiers: ids }, prior);
  if (attribution.kind === "own_reintroduction") throw new DomainError("You've already introduced this person to this company.");

  const prospect: Prospect = {
    id: nextId("p"), scoutId, fullName: input.fullName, email: input.email, phone: input.phone || undefined,
    linkedinUrl: input.linkedinUrl || undefined, title: input.title, companyName: input.companyName,
    companyDomain: input.companyDomain, companySize: input.companySize, industry: input.industry,
  };
  s.prospects.push(prospect);

  const domain = normalizeDomain(input.companyDomain);
  const at = nowIso();
  const i: Introduction = {
    id: nextId("i"), campaignId: c.id, orgId: c.orgId, scoutId, prospectId: prospect.id,
    status: "proposed", dealStage: "none", consent: "none",
    prospectTitle: prospect.title, prospectCompany: prospect.companyName, prospectCompanyDomain: domain ?? "",
    prospectCompanySize: prospect.companySize, prospectIndustry: prospect.industry,
    relationship: input.relationship, relationshipYears: input.relationshipYears,
    relationshipContext: input.relationshipContext, relevanceNote: input.relevanceNote,
    hasConflict: input.hasConflict, conflictDetails: input.hasConflict ? input.conflictDetails : undefined,
    ownershipExpiresAt: ownershipExpiry(new Date(at), c.ownershipWindowDays).toISOString(),
    duplicateOf: attribution.kind === "duplicate" ? attribution.priorId : undefined,
    exclusionMatch: isExcludedAccount(domain, s.exclusions.filter((e) => e.orgId === c.orgId).map((e) => e.domain)),
    proposedAt: at, updatedAt: at,
    history: [{ at, actor: "scout", track: "status", from: null, to: "proposed", note: "Introduction proposed" }],
  };
  s.introductions.push(i);
  if (i.duplicateOf) {
    s.riskFlags.unshift({ id: nextId("r"), entity: "introduction", entityId: i.id, reason: "Possible duplicate of an earlier introduction", severity: "medium", status: "open", createdAt: at });
  }
  audit(scout.name, "introduction.proposed", i.id);
  notify("company", "New introduction", `${i.prospectTitle} at ${i.prospectCompany}, from ${scout.name}.`, `/company/introductions/${i.id}`);
  return i;
}

export function transitionIntroduction(
  id: string, to: IntroductionStatus, actor: Actor, actorName: string,
  opts: { note?: string; meetingAt?: string } = {},
): Introduction {
  const i = intro(id);
  const c = campaignOf(i);
  const from = i.status;
  if (!canTransition(from, to, actor)) {
    throw new DomainError(`You can't move this introduction from "${STATUS_LABEL[from]}" to "${STATUS_LABEL[to]}".`);
  }
  if (requiresNote(to) && !opts.note?.trim()) throw new DomainError("Please give a reason — the other party will see it.");
  if (to === "approved" && capacity(c, statusesFor(c.id, i.id)).remainingSlots < 1) {
    throw new DomainError("This campaign's budget or introduction cap is used up. Increase it to approve more.");
  }
  if (to === "meeting_scheduled") {
    if (!opts.meetingAt) throw new DomainError("Choose the meeting date and time.");
    i.meetingAt = new Date(opts.meetingAt).toISOString();
  }
  const at = nowIso();
  i.status = to;
  i.updatedAt = at;
  if (to === "approved") i.consent = "requested";
  if (to === "rejected" || to === "duplicate") i.rejectionReason = opts.note;
  i.history.push({ at, actor, track: "status", from, to, note: opts.note || undefined });

  if (to === "approved") bumpReputation(i.scoutId, 5);
  if (to === "qualification_verified" && !i.history.some((h, k) => k < i.history.length - 1 && h.to === "qualification_verified")) {
    bumpReputation(i.scoutId, 50);
  }
  syncLedger(i);
  audit(actorName, `introduction.${to}`, i.id, opts.note);

  const where = `${i.prospectTitle} at ${i.prospectCompany}`;
  if (actor !== "scout") notify("scout", STATUS_LABEL[to], `${where}${opts.note ? ` — ${opts.note}` : ""}`, `/scout/introductions/${i.id}`);
  if (actor !== "company") notify("company", STATUS_LABEL[to], where, `/company/introductions/${i.id}`);
  return i;
}

/** The prospect's answer on their confirmation page (double opt-in). */
export function recordConsent(id: string, accept: boolean, relationshipConfirmed: boolean): Introduction {
  const i = intro(id);
  if (i.status !== "approved" || i.consent !== "requested") throw new DomainError("This request is no longer open.");
  const ok = accept && relationshipConfirmed;
  const to: IntroductionStatus = ok ? "consent_confirmed" : "withdrawn";
  const note = ok ? "Prospect confirmed the introduction and the relationship"
    : accept ? "Prospect did not recognise the relationship" : "Prospect declined";
  const at = nowIso();
  i.consent = accept ? "granted" : "declined";
  i.status = to;
  i.updatedAt = at;
  i.history.push({ at, actor: "system", track: "status", from: "approved", to, note });
  if (accept && !relationshipConfirmed) {
    state().riskFlags.unshift({ id: nextId("r"), entity: "introduction", entityId: i.id, reason: "Prospect did not confirm the stated relationship", severity: "high", status: "open", createdAt: at });
  }
  audit("Prospect (confirmation link)", `introduction.consent.${accept ? "granted" : "declined"}`, i.id);
  notify("scout", ok ? "Prospect confirmed" : "Prospect declined", `${i.prospectTitle} at ${i.prospectCompany}. ${ok ? "Make the introduction now." : ""}`, `/scout/introductions/${i.id}`);
  if (ok) notify("company", "Prospect confirmed", `${i.prospectTitle} at ${i.prospectCompany} agreed to be introduced.`, `/company/introductions/${i.id}`);
  return i;
}

export function setDealStage(id: string, to: DealStage, actor: Actor, actorName: string): Introduction {
  const i = intro(id);
  if (!nextDealStages(i.status, i.dealStage, actor).includes(to)) throw new DomainError("That deal stage change isn't allowed yet.");
  const at = nowIso();
  i.history.push({ at, actor, track: "deal", from: i.dealStage, to });
  i.dealStage = to;
  i.updatedAt = at;
  if (to === "closed_won") bumpReputation(i.scoutId, 100);
  syncLedger(i);
  audit(actorName, `introduction.deal.${to}`, i.id);
  if (to === "closed_won") notify("scout", "Closed won", `${i.prospectCompany} became a customer.`, `/scout/introductions/${i.id}`);
  return i;
}

export function settleDealBonus(id: string, to: "approved" | "paid" | "void", actorName: string) {
  const lines = state().ledger.filter((l) => l.introductionId === id && l.kind === "deal_bonus");
  const from: LedgerLine["status"][] = to === "approved" ? ["pending"] : to === "paid" ? ["approved"] : ["pending", "approved"];
  const target = lines.filter((l) => from.includes(l.status));
  if (!target.length) throw new DomainError("No deal bonus in a state that allows this.");
  target.forEach((l) => (l.status = to));
  audit(actorName, `ledger.deal_bonus.${to}`, id);
}

// -----------------------------------------------------------------------------
// Campaigns
// -----------------------------------------------------------------------------
export function createCampaign(orgId: string, input: CampaignInput, submit: boolean, actorName: string): Campaign {
  const c = seed.priceCampaign({
    id: nextId("c"), orgId, status: submit ? "pending_review" : "draft",
    title: input.title, summary: input.summary, productOverview: input.productOverview, campaignType: input.campaignType,
    targetIndustries: input.targetIndustries, targetCompanySizes: input.targetCompanySizes, targetRegions: input.targetRegions,
    targetPersonas: input.targetPersonas, targetTitles: input.targetTitles,
    targetAccounts: input.targetAccounts.map((line) => {
      const [name, dom] = line.split(",").map((x) => x.trim());
      return { name, domain: normalizeDomain(dom ?? "") ?? "" };
    }),
    qualificationCriteria: input.qualificationCriteria, disqualificationCriteria: input.disqualificationCriteria,
    meeting: input.meetingBounty, bonus: input.dealBonus, budget: input.budget, maxIntroductions: input.maxIntroductions,
    expiresAt: new Date(`${input.expiresOn}T23:59:59Z`).toISOString(), createdAt: nowIso(), publishedAt: null,
  });
  state().campaigns.unshift(c);
  audit(actorName, submit ? "campaign.submitted_for_review" : "campaign.draft_created", c.id);
  return c;
}

const COMPANY_CAMPAIGN_MOVES: [CampaignStatus, CampaignStatus][] = [
  ["draft", "pending_review"], ["pending_review", "draft"], ["rejected", "draft"],
  ["active", "paused"], ["active", "closed"], ["paused", "active"], ["paused", "closed"],
];

export function setCampaignStatus(id: string, to: CampaignStatus, actorName: string) {
  const c = state().campaigns.find((x) => x.id === id);
  if (!c) throw new DomainError("Campaign not found.");
  if (!COMPANY_CAMPAIGN_MOVES.some(([a, b]) => a === c.status && b === to)) throw new DomainError("That change needs an administrator.");
  c.status = to;
  audit(actorName, `campaign.${to}`, id);
}

export function reviewCampaign(id: string, approve: boolean, note: string | undefined, actorName: string) {
  const c = state().campaigns.find((x) => x.id === id);
  if (!c || c.status !== "pending_review") throw new DomainError("This campaign is not awaiting review.");
  if (!approve && !note?.trim()) throw new DomainError("Tell the company what to change.");
  c.status = approve ? "active" : "rejected";
  c.reviewNote = note;
  if (approve) c.publishedAt ??= nowIso();
  audit(actorName, approve ? "campaign.approved" : "campaign.rejected", id, note);
}

export function toggleSaved(scoutId: string, campaignId: string): boolean {
  const s = state();
  const list = (s.savedCampaigns[scoutId] ??= []);
  const k = list.indexOf(campaignId);
  if (k >= 0) list.splice(k, 1);
  else list.push(campaignId);
  return k < 0;
}

// -----------------------------------------------------------------------------
// Companies, verification, integrity
// -----------------------------------------------------------------------------
export function addExclusion(orgId: string, e: Omit<Exclusion, "orgId">, actorName: string) {
  const s = state();
  if (s.exclusions.some((x) => x.orgId === orgId && x.domain === e.domain)) throw new DomainError("That domain is already on your list.");
  s.exclusions.push({ orgId, ...e });
  audit(actorName, "exclusion.added", orgId, e.kind);
}

export function removeExclusion(orgId: string, domain: string, actorName: string) {
  const s = state();
  s.exclusions = s.exclusions.filter((x) => !(x.orgId === orgId && x.domain === domain));
  audit(actorName, "exclusion.removed", orgId);
}

export function setVerification(entity: "scout" | "organization", id: string, status: "verified" | "rejected" | "suspended", actorName: string) {
  const s = state();
  const target = entity === "scout" ? s.scouts.find((x) => x.id === id) : s.organizations.find((x) => x.id === id);
  if (!target) throw new DomainError("Not found.");
  target.verification = status;
  audit(actorName, `${entity}.verification.${status}`, id);
}

export function fileReport(raisedBy: string, r: Omit<Dispute, "id" | "raisedBy" | "status" | "createdAt">) {
  state().disputes.unshift({ id: nextId("d"), raisedBy, status: "open", createdAt: nowIso(), ...r });
  audit(raisedBy, `report.${r.kind}`, r.introductionId ?? "platform");
}

export function setDisputeStatus(id: string, status: Dispute["status"], actorName: string) {
  const d = state().disputes.find((x) => x.id === id);
  if (!d) throw new DomainError("Dispute not found.");
  d.status = status;
  audit(actorName, `dispute.${status}`, id);
}

export function setRiskFlagStatus(id: string, status: "reviewed" | "dismissed", actorName: string) {
  const f = state().riskFlags.find((x) => x.id === id);
  if (!f) throw new DomainError("Flag not found.");
  f.status = status;
  audit(actorName, `risk_flag.${status}`, f.entityId);
}

export function markNotificationsRead(audience: Notification["audience"]) {
  state().notifications.filter((n) => n.audience === audience).forEach((n) => (n.read = true));
}

export { scoutName };
