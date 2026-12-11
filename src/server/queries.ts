import "server-only";
/**
 * Data access layer. Pages read ONLY through this file. Each function returns
 * exactly what one viewer is allowed to see, mirroring the database's
 * row-level security (e.g. a company never receives a prospect's identity
 * before consent). In Milestone 2 the bodies become Supabase queries; the
 * signatures stay the same so pages don't change.
 */
import { connection } from "next/server";
import type {
  Campaign, Introduction, LedgerLine, Organization, Prospect, Scout,
} from "@/data/fixtures";
import { DEMO } from "@/data/fixtures";
import { capacity, isAcceptingIntroductions, type Capacity } from "@/lib/domain/campaign";
import { IDENTITY_VISIBLE } from "@/lib/domain/introduction-status";
import { state } from "./demo-store";
import { brand } from "@/config/brand";

export type { Campaign, Introduction, LedgerLine, Organization, Prospect, Scout };
export type CampaignView = Campaign & { org: Organization; capacity: Capacity; accepting: boolean; introductionCount: number };
export type ScoutStats = { introductions: number; approved: number; meetings: number; deals: number; approvalRate: number };

const LIVE = new Set(["active", "paused", "closed"]);
const MEETING_DONE = new Set(["meeting_completed", "qualification_verified", "reward_approved", "reward_paid"]);

/** Every read is per-request (the demo store changes), never prerendered. */
async function fresh() {
  await connection();
  return state();
}

function view(c: Campaign): CampaignView {
  const s = state();
  const intros = s.introductions.filter((i) => i.campaignId === c.id);
  const cap = capacity(c, intros.map((i) => i.status));
  return {
    ...c, org: s.organizations.find((o) => o.id === c.orgId)!, capacity: cap,
    accepting: isAcceptingIntroductions(c, cap), introductionCount: intros.length,
  };
}

function scoutStats(scoutId: string): ScoutStats {
  const mine = state().introductions.filter((i) => i.scoutId === scoutId);
  const reviewed = mine.filter((i) => !["proposed", "under_review", "withdrawn"].includes(i.status));
  const approved = mine.filter((i) => i.history.some((h) => h.to === "approved"));
  return {
    introductions: mine.length,
    approved: approved.length,
    meetings: mine.filter((i) => i.history.some((h) => h.to === "qualification_verified")).length,
    deals: mine.filter((i) => i.dealStage === "closed_won").length,
    approvalRate: reviewed.length ? approved.length / reviewed.length : 0,
  };
}

/** What a company may see about an introduction: identity only after consent. */
function forCompany(i: Introduction) {
  const s = state();
  const identityVisible = IDENTITY_VISIBLE.has(i.status) && i.consent === "granted";
  const scout = s.scouts.find((x) => x.id === i.scoutId)!;
  return {
    ...i,
    campaign: view(s.campaigns.find((c) => c.id === i.campaignId)!),
    scout: { ...scout, stats: scoutStats(scout.id) },
    prospect: identityVisible ? s.prospects.find((p) => p.id === i.prospectId)! : null,
  };
}
export type CompanyIntroduction = ReturnType<typeof forCompany>;

function forScout(i: Introduction) {
  const s = state();
  return {
    ...i,
    campaign: view(s.campaigns.find((c) => c.id === i.campaignId)!),
    prospect: s.prospects.find((p) => p.id === i.prospectId)!,
    earnings: s.ledger.filter((l) => l.introductionId === i.id && l.account === "scout_payable"),
  };
}
export type ScoutIntroduction = ReturnType<typeof forScout>;

// -----------------------------------------------------------------------------
// Public
// -----------------------------------------------------------------------------
export async function listActiveCampaigns(): Promise<CampaignView[]> {
  const s = await fresh();
  return s.campaigns.filter((c) => c.status === "active").map(view).filter((c) => c.accepting);
}

export async function getCampaign(id: string): Promise<CampaignView | null> {
  const s = await fresh();
  const c = s.campaigns.find((x) => x.id === id && LIVE.has(x.status));
  return c ? view(c) : null;
}

export async function getMarketplaceStats() {
  const s = await fresh();
  const live = s.campaigns.filter((c) => c.status === "active").map(view).filter((c) => c.accepting);
  const rewards = live.map((c) => c.scoutMeetingRewardCents).sort((a, b) => a - b);
  return {
    activeCampaigns: live.length,
    openRewardsCents: live.reduce((n, c) => n + c.capacity.remainingSlots * c.scoutMeetingRewardCents, 0),
    medianMeetingRewardCents: rewards[Math.floor(rewards.length / 2)] ?? 0,
    verifiedScouts: s.scouts.filter((x) => x.verification === "verified").length,
    meetingsHeld: s.introductions.filter((i) => MEETING_DONE.has(i.status)).length,
  };
}

export async function getOrganizationBySlug(slug: string) {
  const s = await fresh();
  const org = s.organizations.find((o) => o.slug === slug && o.verification === "verified");
  if (!org) return null;
  const campaigns = s.campaigns.filter((c) => c.orgId === org.id && c.status === "active").map(view);
  const intros = s.introductions.filter((i) => i.orgId === org.id);
  const reviewed = intros.filter((i) => !["proposed", "under_review"].includes(i.status));
  const paid = s.ledger.filter((l) => l.orgId === org.id && l.account === "company_payable" && l.status === "paid");
  return {
    org, campaigns,
    stats: {
      meetingsHeld: intros.filter((i) => MEETING_DONE.has(i.status)).length,
      reviewRate: intros.length ? reviewed.length / intros.length : 0,
      rewardsPaidCents: -paid.reduce((n, l) => n + l.amountCents, 0),
    },
  };
}

export async function getScoutByHandle(handle: string) {
  const s = await fresh();
  const scout = s.scouts.find((x) => x.handle === handle && x.verification === "verified");
  return scout ? { ...scout, stats: scoutStats(scout.id) } : null;
}

export async function listTopScouts(limit = 4) {
  const s = await fresh();
  return s.scouts.filter((x) => x.verification === "verified")
    .sort((a, b) => b.reputation - a.reputation).slice(0, limit)
    .map((x) => ({ ...x, stats: scoutStats(x.id) }));
}

/** For the prospect's own confirmation page. Shows only what the prospect needs to decide. */
export async function getConsentRequest(introductionId: string) {
  const s = await fresh();
  const i = s.introductions.find((x) => x.id === introductionId);
  if (!i) return null;
  const c = view(s.campaigns.find((x) => x.id === i.campaignId)!);
  const p = s.prospects.find((x) => x.id === i.prospectId)!;
  const scout = s.scouts.find((x) => x.id === i.scoutId)!;
  return {
    id: i.id, open: i.status === "approved" && i.consent === "requested", status: i.status,
    prospectFirstName: p.fullName.split(" ")[0], scoutName: scout.name, scoutHeadline: scout.headline,
    relationship: i.relationship, relationshipYears: i.relationshipYears,
    companyName: c.org.name, companyDescription: c.org.description, campaignTitle: c.title,
    scoutRewardCents: c.scoutMeetingRewardCents,
    scoutDealRewardCents: c.scoutDealRewardCents,
  };
}

// -----------------------------------------------------------------------------
// Scout workspace (demo Scout until sign-in exists)
// -----------------------------------------------------------------------------
export async function getCurrentScout() {
  const s = await fresh();
  const scout = s.scouts.find((x) => x.id === DEMO.scoutId)!;
  return { ...scout, stats: scoutStats(scout.id) };
}

export async function getScoutIntroductions() {
  const s = await fresh();
  return s.introductions.filter((i) => i.scoutId === DEMO.scoutId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map(forScout);
}

export async function getScoutIntroduction(id: string) {
  const s = await fresh();
  const i = s.introductions.find((x) => x.id === id && x.scoutId === DEMO.scoutId);
  return i ? forScout(i) : null;
}

export async function getSavedCampaignIds(): Promise<string[]> {
  const s = await fresh();
  return [...(s.savedCampaigns[DEMO.scoutId] ?? [])];
}

export async function getSavedCampaigns(): Promise<CampaignView[]> {
  const s = await fresh();
  const ids = s.savedCampaigns[DEMO.scoutId] ?? [];
  return s.campaigns.filter((c) => ids.includes(c.id) && LIVE.has(c.status)).map(view);
}

export async function getScoutEarnings() {
  const s = await fresh();
  const lines = s.ledger.filter((l) => l.account === "scout_payable" && l.scoutId === DEMO.scoutId && l.status !== "void");
  const sum = (st: LedgerLine["status"][]) => lines.filter((l) => st.includes(l.status)).reduce((n, l) => n + l.amountCents, 0);
  const pipeline = s.introductions
    .filter((i) => i.scoutId === DEMO.scoutId && ["approved", "consent_confirmed", "introduction_made", "meeting_scheduled", "meeting_completed"].includes(i.status))
    .reduce((n, i) => n + s.campaigns.find((c) => c.id === i.campaignId)!.scoutMeetingRewardCents, 0);
  return {
    lines: lines.map((l) => ({ ...l, introduction: forScout(s.introductions.find((i) => i.id === l.introductionId)!) }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    paidCents: sum(["paid"]), approvedCents: sum(["approved"]), pendingCents: sum(["pending"]), pipelineCents: pipeline,
  };
}

export async function getNotifications(audience: "scout" | "company") {
  const s = await fresh();
  return s.notifications.filter((n) => n.audience === audience);
}

// -----------------------------------------------------------------------------
// Company workspace (demo company until sign-in exists)
// -----------------------------------------------------------------------------
export async function getCurrentCompany() {
  const s = await fresh();
  const org = s.organizations.find((o) => o.id === DEMO.orgId)!;
  return { org, userName: DEMO.companyUserName };
}

export async function getCompanyCampaigns(): Promise<CampaignView[]> {
  const s = await fresh();
  return s.campaigns.filter((c) => c.orgId === DEMO.orgId).map(view);
}

export async function getCompanyIntroductions(): Promise<CompanyIntroduction[]> {
  const s = await fresh();
  return s.introductions.filter((i) => i.orgId === DEMO.orgId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map(forCompany);
}

export async function getCompanyIntroduction(id: string): Promise<CompanyIntroduction | null> {
  const s = await fresh();
  const i = s.introductions.find((x) => x.id === id && x.orgId === DEMO.orgId);
  return i ? forCompany(i) : null;
}

export async function getCompanyBilling() {
  const s = await fresh();
  const lines = s.ledger.filter((l) => l.orgId === DEMO.orgId && l.account === "company_payable" && l.status !== "void");
  const sum = (st: LedgerLine["status"][]) => -lines.filter((l) => st.includes(l.status)).reduce((n, l) => n + l.amountCents, 0);
  const campaigns = s.campaigns.filter((c) => c.orgId === DEMO.orgId && c.status !== "draft").map(view);
  return {
    lines: lines.map((l) => ({ ...l, introduction: forCompany(s.introductions.find((i) => i.id === l.introductionId)!) }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    paidCents: sum(["paid"]), dueCents: sum(["approved"]), pendingCents: sum(["pending"]),
    committedCents: campaigns.reduce((n, c) => n + c.capacity.committedCents, 0),
    budgetCents: campaigns.reduce((n, c) => n + c.budgetCents, 0),
    campaigns,
  };
}

export async function getCompanyTeam() {
  const s = await fresh();
  return s.members.filter((m) => m.orgId === DEMO.orgId);
}

export async function getCompanyExclusions() {
  const s = await fresh();
  return s.exclusions.filter((e) => e.orgId === DEMO.orgId);
}

// -----------------------------------------------------------------------------
// Admin
// -----------------------------------------------------------------------------
export async function getAdminData() {
  const s = await fresh();
  const intros = s.introductions.map((i) => ({
    ...i,
    campaign: view(s.campaigns.find((c) => c.id === i.campaignId)!),
    scout: s.scouts.find((x) => x.id === i.scoutId)!,
  }));
  const revenue = s.ledger.filter((l) => l.account === "platform_revenue" && l.status !== "void");
  return {
    organizations: s.organizations.map((o) => ({
      ...o,
      campaigns: s.campaigns.filter((c) => c.orgId === o.id).length,
      introductions: s.introductions.filter((i) => i.orgId === o.id).length,
    })),
    scouts: s.scouts.map((x) => ({ ...x, stats: scoutStats(x.id) })),
    campaigns: s.campaigns.map(view),
    introductions: intros,
    ledger: s.ledger.map((l) => ({ ...l, introduction: intros.find((i) => i.id === l.introductionId)! })),
    disputes: s.disputes,
    riskFlags: s.riskFlags,
    auditLog: s.auditLog,
    metrics: {
      activeCampaigns: s.campaigns.filter((c) => c.status === "active").length,
      introductions: s.introductions.length,
      meetings: s.introductions.filter((i) => MEETING_DONE.has(i.status)).length,
      closedWon: s.introductions.filter((i) => i.dealStage === "closed_won").length,
      recognizedRevenueCents: revenue.filter((l) => l.status === "paid").reduce((n, l) => n + l.amountCents, 0),
      pipelineRevenueCents: revenue.filter((l) => l.status !== "paid").reduce((n, l) => n + l.amountCents, 0),
      gmvCents: -s.ledger.filter((l) => l.account === "company_payable" && l.status !== "void").reduce((n, l) => n + l.amountCents, 0),
    },
  };
}

/** Labels for the demo identities shown in each workspace's sidebar. */
export const demoIdentity = {
  scout: "Mara Okafor (demo)",
  company: "Jordan Ellis · Cadence Voice (demo)",
  admin: `${brand.name} Ops (demo)`,
} as const;
