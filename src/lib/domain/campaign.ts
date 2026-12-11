/**
 * Campaign capacity. A company can never owe more than it agreed to: every
 * approval reserves one meeting reward against the campaign's budget and
 * introduction cap. Must match the check in `transition_introduction()`.
 */
import { COMMITTED, type IntroductionStatus } from "./introduction-status";

export type CampaignStatus = "draft" | "pending_review" | "active" | "paused" | "closed" | "rejected";

export const CAMPAIGN_STATUS_LABEL: Record<CampaignStatus, string> = {
  draft: "Draft",
  pending_review: "In review",
  active: "Active",
  paused: "Paused",
  closed: "Closed",
  rejected: "Changes requested",
};

export interface CampaignCapacityInput {
  meetingBountyCents: number;
  budgetCents: number;
  maxIntroductions: number;
}

export interface Capacity {
  committed: number;
  committedCents: number;
  remainingSlots: number;
  remainingBudgetCents: number;
  full: boolean;
}

export function capacity(c: CampaignCapacityInput, statuses: IntroductionStatus[]): Capacity {
  const committed = statuses.filter((s) => COMMITTED.has(s)).length;
  const committedCents = committed * c.meetingBountyCents;
  const byBudget = Math.floor((c.budgetCents - committedCents) / c.meetingBountyCents);
  const remainingSlots = Math.max(0, Math.min(c.maxIntroductions - committed, byBudget));
  return {
    committed,
    committedCents,
    remainingSlots,
    remainingBudgetCents: Math.max(0, c.budgetCents - committedCents),
    full: remainingSlots === 0,
  };
}

/** Whether one more approval fits. */
export function canApproveAnother(c: CampaignCapacityInput, statuses: IntroductionStatus[]): boolean {
  return capacity(c, statuses).remainingSlots > 0;
}

export function isAcceptingIntroductions(
  c: { status: CampaignStatus; expiresAt: string },
  cap: Capacity,
  now: Date = new Date(),
): boolean {
  return c.status === "active" && new Date(c.expiresAt) > now && !cap.full;
}
