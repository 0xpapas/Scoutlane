/**
 * Candidate submission lifecycle. This file and `submission_transition_allowed()`
 * in the database migration must describe the same rules; a test compares them.
 */

export const SUBMISSION_STATUSES = [
  "submitted",
  "under_review",
  "accepted_for_screening",
  "interviewing",
  "final_interview",
  "offer_extended",
  "offer_accepted",
  "hired",
  "guarantee_period",
  "bounty_payable",
  "bounty_paid",
  "rejected",
  "withdrawn",
] as const;

export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];
export type Actor = "employer" | "scout" | "admin";

export const STATUS_LABEL: Record<SubmissionStatus, string> = {
  submitted: "Submitted",
  under_review: "Under review",
  accepted_for_screening: "Accepted for screening",
  interviewing: "Interviewing",
  final_interview: "Final interview",
  offer_extended: "Offer extended",
  offer_accepted: "Offer accepted",
  hired: "Hired",
  guarantee_period: "Guarantee period",
  bounty_payable: "Bounty payable",
  bounty_paid: "Bounty paid",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

export type StatusTone = "neutral" | "info" | "progress" | "success" | "warning" | "danger";

export const STATUS_TONE: Record<SubmissionStatus, StatusTone> = {
  submitted: "neutral",
  under_review: "neutral",
  accepted_for_screening: "info",
  interviewing: "progress",
  final_interview: "progress",
  offer_extended: "warning",
  offer_accepted: "warning",
  hired: "success",
  guarantee_period: "success",
  bounty_payable: "success",
  bounty_paid: "success",
  rejected: "danger",
  withdrawn: "danger",
};

export const TERMINAL: ReadonlySet<SubmissionStatus> = new Set(["bounty_paid", "rejected", "withdrawn"]);

/** Pipeline columns shown to employers (terminal states are listed separately). */
export const PIPELINE_COLUMNS: { label: string; statuses: SubmissionStatus[] }[] = [
  { label: "New", statuses: ["submitted", "under_review"] },
  { label: "Screening", statuses: ["accepted_for_screening"] },
  { label: "Interviews", statuses: ["interviewing", "final_interview"] },
  { label: "Offer", statuses: ["offer_extended", "offer_accepted"] },
  { label: "Placed", statuses: ["hired", "guarantee_period", "bounty_payable", "bounty_paid"] },
];

const EMPLOYER: Partial<Record<SubmissionStatus, SubmissionStatus[]>> = {
  submitted: ["under_review", "rejected"],
  under_review: ["accepted_for_screening", "rejected"],
  accepted_for_screening: ["interviewing", "rejected"],
  interviewing: ["final_interview", "offer_extended", "rejected"],
  final_interview: ["offer_extended", "rejected"],
  offer_extended: ["offer_accepted", "rejected"],
  offer_accepted: ["hired", "rejected"],
  hired: ["guarantee_period"],
};

const SCOUT_WITHDRAWABLE: SubmissionStatus[] = [
  "submitted",
  "under_review",
  "accepted_for_screening",
  "interviewing",
  "final_interview",
  "offer_extended",
];

const ADMIN_ONLY: Partial<Record<SubmissionStatus, SubmissionStatus[]>> = {
  guarantee_period: ["bounty_payable", "rejected"],
  bounty_payable: ["bounty_paid"],
};

/** Transitions an actor may make on their own authority (before admin override). */
export function nextStatuses(from: SubmissionStatus, actor: Actor): SubmissionStatus[] {
  if (actor === "scout") return SCOUT_WITHDRAWABLE.includes(from) ? ["withdrawn"] : [];
  if (actor === "employer") return EMPLOYER[from] ?? [];
  // Admins: their own powers, plus anything an employer can do, plus rejecting any live submission.
  const set = new Set<SubmissionStatus>([...(ADMIN_ONLY[from] ?? []), ...(EMPLOYER[from] ?? [])]);
  if (from === "hired") set.add("guarantee_period");
  if (!["bounty_payable", "bounty_paid", "rejected", "withdrawn"].includes(from)) set.add("rejected");
  return SUBMISSION_STATUSES.filter((s) => set.has(s));
}

export function canTransition(from: SubmissionStatus, to: SubmissionStatus, actor: Actor): boolean {
  return nextStatuses(from, actor).includes(to);
}

export function requiresNote(to: SubmissionStatus): boolean {
  return to === "rejected";
}

export interface StatusEvent {
  from: SubmissionStatus | null;
  to: SubmissionStatus;
  at: string;
  note?: string;
}
