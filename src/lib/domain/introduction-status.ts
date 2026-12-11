/**
 * Introduction lifecycle. This file and `introduction_transition_allowed()` /
 * `deal_transition_allowed()` in the database migration must describe the same
 * rules; a test compares every combination.
 *
 * Two tracks:
 *  - `status`: the path to the meeting reward (proposed → … → reward_paid).
 *  - `dealStage`: what happens after the meeting (opportunity → closed won/lost).
 *    Kept separate so a Scout's meeting reward never waits on a long sales cycle.
 */

export const INTRODUCTION_STATUSES = [
  "proposed",
  "under_review",
  "approved",
  "consent_confirmed",
  "introduction_made",
  "meeting_scheduled",
  "meeting_completed",
  "qualification_verified",
  "reward_approved",
  "reward_paid",
  "rejected",
  "duplicate",
  "withdrawn",
  "meeting_canceled",
  "no_show",
  "disputed",
] as const;
export type IntroductionStatus = (typeof INTRODUCTION_STATUSES)[number];

export const DEAL_STAGES = ["none", "opportunity_created", "closed_won", "closed_lost"] as const;
export type DealStage = (typeof DEAL_STAGES)[number];

/**
 * Who is acting. `system` is the server acting on the prospect's own confirmation
 * link (the prospect has no account).
 */
export type Actor = "company" | "scout" | "admin" | "system";

export const STATUS_LABEL: Record<IntroductionStatus, string> = {
  proposed: "Proposed",
  under_review: "Under review",
  approved: "Approved",
  consent_confirmed: "Prospect confirmed",
  introduction_made: "Introduction made",
  meeting_scheduled: "Meeting scheduled",
  meeting_completed: "Meeting completed",
  qualification_verified: "Qualification verified",
  reward_approved: "Reward approved",
  reward_paid: "Reward paid",
  rejected: "Rejected",
  duplicate: "Duplicate",
  withdrawn: "Withdrawn",
  meeting_canceled: "Meeting canceled",
  no_show: "No-show",
  disputed: "Disputed",
};

export const DEAL_LABEL: Record<DealStage, string> = {
  none: "No opportunity yet",
  opportunity_created: "Opportunity created",
  closed_won: "Closed won",
  closed_lost: "Closed lost",
};

export type StatusTone = "neutral" | "info" | "progress" | "success" | "warning" | "danger";

export const STATUS_TONE: Record<IntroductionStatus, StatusTone> = {
  proposed: "neutral",
  under_review: "neutral",
  approved: "info",
  consent_confirmed: "info",
  introduction_made: "progress",
  meeting_scheduled: "progress",
  meeting_completed: "progress",
  qualification_verified: "success",
  reward_approved: "success",
  reward_paid: "success",
  rejected: "danger",
  duplicate: "danger",
  withdrawn: "neutral",
  meeting_canceled: "warning",
  no_show: "warning",
  disputed: "warning",
};

export const DEAL_TONE: Record<DealStage, StatusTone> = {
  none: "neutral",
  opportunity_created: "info",
  closed_won: "success",
  closed_lost: "neutral",
};

/** The ten main steps, in order, for progress displays. */
export const MAIN_PATH: IntroductionStatus[] = INTRODUCTION_STATUSES.slice(0, 10) as IntroductionStatus[];

/** No further change is possible. (Rejected/duplicate/no-show can still be disputed.) */
export const TERMINAL: ReadonlySet<IntroductionStatus> = new Set(["reward_paid", "withdrawn"]);

/** States that hold a slot in the campaign's budget (company has said yes and it isn't over). */
export const COMMITTED: ReadonlySet<IntroductionStatus> = new Set([
  "approved", "consent_confirmed", "introduction_made", "meeting_scheduled", "meeting_canceled",
  "meeting_completed", "qualification_verified", "reward_approved", "reward_paid", "disputed",
]);

/** Before this point the company sees only role, company and relationship — never the prospect's identity. */
export const IDENTITY_VISIBLE: ReadonlySet<IntroductionStatus> = new Set([
  "consent_confirmed", "introduction_made", "meeting_scheduled", "meeting_completed",
  "qualification_verified", "reward_approved", "reward_paid", "meeting_canceled", "no_show", "disputed",
]);

/** Columns of the company's introduction pipeline. */
export const PIPELINE_COLUMNS: { label: string; statuses: IntroductionStatus[] }[] = [
  { label: "New", statuses: ["proposed", "under_review"] },
  { label: "Awaiting prospect", statuses: ["approved"] },
  { label: "Introduced", statuses: ["consent_confirmed", "introduction_made"] },
  { label: "Meeting", statuses: ["meeting_scheduled", "meeting_canceled"] },
  { label: "Completed", statuses: ["meeting_completed", "qualification_verified", "reward_approved", "reward_paid"] },
];

type Rules = Partial<Record<IntroductionStatus, IntroductionStatus[]>>;

const COMPANY: Rules = {
  proposed: ["under_review", "approved", "rejected", "duplicate"],
  under_review: ["approved", "rejected", "duplicate"],
  introduction_made: ["meeting_scheduled"],
  meeting_scheduled: ["meeting_completed", "meeting_canceled", "no_show"],
  meeting_canceled: ["meeting_scheduled"],
  meeting_completed: ["rejected"], // "not qualified", reason required; the Scout can dispute
  qualification_verified: ["disputed"],
  reward_approved: ["disputed"],
};

const SCOUT: Rules = {
  proposed: ["withdrawn"],
  under_review: ["withdrawn"],
  approved: ["withdrawn"],
  consent_confirmed: ["introduction_made", "withdrawn"],
  introduction_made: ["meeting_scheduled", "withdrawn"],
  meeting_scheduled: ["meeting_canceled", "withdrawn"],
  meeting_canceled: ["meeting_scheduled", "withdrawn"],
  rejected: ["disputed"],
  duplicate: ["disputed"],
  no_show: ["disputed"],
};

/** The prospect's confirmation link: they either confirm or decline. */
const SYSTEM: Rules = {
  approved: ["consent_confirmed", "withdrawn"],
};

const ADMIN_ONLY: Rules = {
  meeting_completed: ["qualification_verified"],
  qualification_verified: ["reward_approved"],
  reward_approved: ["reward_paid"],
  disputed: ["meeting_completed", "qualification_verified", "rejected", "duplicate"],
};

/** Admins can reject anything that isn't finished or already paid out. */
const ADMIN_CANNOT_REJECT: ReadonlySet<IntroductionStatus> = new Set([
  "reward_approved", "reward_paid", "rejected", "duplicate", "withdrawn",
]);

/** Transitions an actor may make. Admins may also do anything a company can. */
export function nextStatuses(from: IntroductionStatus, actor: Actor): IntroductionStatus[] {
  const rules = actor === "company" ? COMPANY : actor === "scout" ? SCOUT : actor === "system" ? SYSTEM : null;
  if (rules) return rules[from] ?? [];
  const set = new Set<IntroductionStatus>([...(ADMIN_ONLY[from] ?? []), ...(COMPANY[from] ?? [])]);
  if (!ADMIN_CANNOT_REJECT.has(from)) set.add("rejected");
  return INTRODUCTION_STATUSES.filter((s) => set.has(s));
}

export function canTransition(from: IntroductionStatus, to: IntroductionStatus, actor: Actor): boolean {
  return nextStatuses(from, actor).includes(to);
}

/** A written reason is required for these moves (shown to the other party). */
export function requiresNote(to: IntroductionStatus): boolean {
  return to === "rejected" || to === "duplicate" || to === "disputed";
}

/** Deal stage moves. Only possible once the meeting has actually happened. */
export const DEAL_ELIGIBLE: ReadonlySet<IntroductionStatus> = new Set([
  "meeting_completed", "qualification_verified", "reward_approved", "reward_paid",
]);

const DEAL_RULES: Partial<Record<DealStage, DealStage[]>> = {
  none: ["opportunity_created"],
  opportunity_created: ["closed_won", "closed_lost"],
};

export function nextDealStages(status: IntroductionStatus, from: DealStage, actor: Actor): DealStage[] {
  if (actor !== "company" && actor !== "admin") return [];
  if (!DEAL_ELIGIBLE.has(status)) return [];
  return DEAL_RULES[from] ?? [];
}

export interface StatusEvent {
  from: IntroductionStatus | null;
  to: IntroductionStatus;
  at: string;
  actor: Actor | "scout_submit";
  note?: string;
}
