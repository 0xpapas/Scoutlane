import "server-only";
/**
 * Data access layer. Pages import ONLY from here, never from fixtures or the
 * database client directly. In Milestone 2 each function's body is replaced
 * with a Supabase query (RLS then decides what the caller may see); the
 * signatures stay the same so pages do not change.
 */
import {
  auditLog, bounties, DEMO, disputes, ledger, organizations, riskFlags, scouts, submissions,
  type Bounty, type Organization, type Scout, type Submission,
} from "@/data/fixtures";

export type { Bounty, Organization, Scout, Submission };
export type BountyWithOrg = Bounty & { org: Organization };

const withOrg = (b: Bounty): BountyWithOrg => ({ ...b, org: organizations.find((o) => o.id === b.orgId)! });

export async function listPublishedBounties(): Promise<BountyWithOrg[]> {
  return bounties.filter((b) => b.status === "published").map(withOrg);
}

export async function getBounty(id: string): Promise<BountyWithOrg | null> {
  const b = bounties.find((x) => x.id === id && x.status === "published");
  return b ? withOrg(b) : null;
}

export async function getOrganization(slug: string) {
  const org = organizations.find((o) => o.slug === slug);
  if (!org) return null;
  return { org, bounties: bounties.filter((b) => b.orgId === org.id && b.status === "published").map(withOrg) };
}

export async function getScoutByHandle(handle: string): Promise<Scout | null> {
  return scouts.find((s) => s.handle === handle && s.verification === "verified") ?? null;
}

export async function listTopScouts(limit = 4): Promise<Scout[]> {
  return scouts.filter((s) => s.verification === "verified").sort((a, b) => b.reputation - a.reputation).slice(0, limit);
}

/** Scout's own view. Candidate details are visible to the owning scout. */
export async function getScoutWorkspace() {
  const scout = scouts.find((s) => s.id === DEMO.scoutId)!;
  const mine = submissions
    .filter((s) => s.scoutId === scout.id)
    .map((s) => ({ ...s, bounty: withOrg(bounties.find((b) => b.id === s.bountyId)!) }));
  const lines = ledger.filter((l) => l.account === "scout_payable" && mine.some((s) => s.id === l.submissionId));
  return { scout, submissions: mine, ledger: lines.map((l) => ({ ...l, submission: mine.find((s) => s.id === l.submissionId)! })) };
}

/** Employer's view. Submissions without granted consent are counted but never shown. */
export async function getEmployerWorkspace() {
  const org = organizations.find((o) => o.id === DEMO.employerOrgId)!;
  const orgBounties = bounties.filter((b) => b.orgId === org.id).map(withOrg);
  const all = submissions.filter((s) => orgBounties.some((b) => b.id === s.bountyId));
  const visible = all
    .filter((s) => s.consent === "granted")
    .map((s) => ({ ...s, scout: scouts.find((x) => x.id === s.scoutId)!, bounty: orgBounties.find((b) => b.id === s.bountyId)! }));
  const obligations = ledger.filter((l) => l.account === "employer_payable" && all.some((s) => s.id === l.submissionId));
  return { org, bounties: orgBounties, submissions: visible, awaitingConsent: all.length - visible.length, obligations, contactName: DEMO.employerName };
}

export async function getAdminOverview() {
  const placed = submissions.filter((s) => ["hired", "guarantee_period", "bounty_payable", "bounty_paid"].includes(s.status));
  const revenue = ledger.filter((l) => l.account === "platform_revenue" && l.status !== "void");
  return {
    pendingOrgs: organizations.filter((o) => o.verification === "pending"),
    pendingScouts: scouts.filter((s) => s.verification === "pending"),
    pendingBounties: bounties.filter((b) => b.status === "pending_review").map(withOrg),
    duplicates: submissions.filter((s) => s.duplicateOf),
    payable: submissions.filter((s) => s.status === "bounty_payable").map((s) => ({
      ...s, bounty: withOrg(bounties.find((b) => b.id === s.bountyId)!), scout: scouts.find((x) => x.id === s.scoutId)!,
    })),
    disputes, riskFlags, auditLog,
    metrics: {
      liveBounties: bounties.filter((b) => b.status === "published").length,
      openBountyValueCents: bounties.filter((b) => b.status === "published").reduce((n, b) => n + b.bountyCents, 0),
      submissions: submissions.length,
      placements: placed.length,
      recognizedRevenueCents: revenue.filter((l) => l.status === "paid").reduce((n, l) => n + l.amountCents, 0),
      pipelineRevenueCents: revenue.filter((l) => l.status !== "paid").reduce((n, l) => n + l.amountCents, 0),
    },
  };
}

export async function getMarketplaceStats() {
  const live = bounties.filter((b) => b.status === "published");
  return {
    liveBounties: live.length,
    openValueCents: live.reduce((n, b) => n + b.bountyCents, 0),
    medianRewardCents: [...live].sort((a, b) => a.scoutRewardCents - b.scoutRewardCents)[Math.floor(live.length / 2)].scoutRewardCents,
    verifiedScouts: scouts.filter((s) => s.verification === "verified").length,
  };
}
