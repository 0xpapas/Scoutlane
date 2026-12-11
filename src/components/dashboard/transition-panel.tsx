"use client";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import {
  DEAL_LABEL, nextDealStages, nextStatuses, requiresNote,
  type Actor, type DealStage, type IntroductionStatus,
} from "@/lib/domain/introduction-status";
import { dealStageAction, transitionAction } from "@/server/actions";
import { ActionForm } from "./action-form";
import { brand } from "@/config/brand";

const ACTION_LABEL: Partial<Record<IntroductionStatus, string>> = {
  under_review: "Start review",
  approved: "Approve introduction",
  rejected: "Reject",
  duplicate: "Mark as duplicate",
  withdrawn: "Withdraw",
  introduction_made: "I've made the introduction",
  meeting_scheduled: "Record meeting time",
  meeting_completed: "Meeting took place",
  meeting_canceled: "Meeting canceled",
  no_show: "Prospect didn't attend",
  qualification_verified: "Verify qualified meeting",
  reward_approved: "Approve reward",
  reward_paid: "Mark reward paid (simulated)",
  disputed: "Open a dispute",
};

const NEGATIVE = new Set<IntroductionStatus>(["rejected", "duplicate", "withdrawn", "no_show", "meeting_canceled"]);

const HINT: Partial<Record<Actor, Partial<Record<IntroductionStatus, string>>>> = {
  company: {
    proposed: "Approving reserves one meeting reward from your budget and asks the prospect to confirm. You'll see their name and contact details once they do.",
    under_review: "Approving reserves one meeting reward from your budget and asks the prospect to confirm.",
    meeting_scheduled: `Confirm the meeting took place only if it happened. ${brand.name} then verifies it before any reward is owed.`,
    meeting_completed: "If the prospect turned out not to meet your qualification criteria, reject with a reason. The Scout can dispute.",
  },
  scout: {
    consent_confirmed: "Your prospect confirmed. Send a short email introducing them to the company, copying both, then record it here.",
    introduction_made: "Once a time is agreed, record it so both sides can track it.",
  },
  admin: {
    meeting_completed: "Check the company's confirmation (and, when available, the prospect's) before verifying. Verifying creates the payable reward.",
    qualification_verified: "Approving queues the reward for payout.",
  },
};

export function TransitionPanel({ introductionId, area, status }: {
  introductionId: string; area: "scout" | "company" | "admin"; status: IntroductionStatus;
}) {
  const actor: Actor = area;
  const options = nextStatuses(status, actor).filter((s) => ACTION_LABEL[s]);
  if (!options.length) return <p className="text-[12.5px] text-fg-muted">No action needed from you right now.</p>;
  const needsNote = options.some(requiresNote);
  const needsDate = options.includes("meeting_scheduled");
  const hint = HINT[actor]?.[status];
  return (
    <ActionForm action={transitionAction} hidden={{ introductionId, area }} className="space-y-3">
      {hint && <p className="text-[12.5px] text-fg-muted">{hint}</p>}
      {needsDate && (
        <Field label="Meeting date and time" htmlFor={`meetingAt-${introductionId}`} hint="Required to record a meeting.">
          <Input id={`meetingAt-${introductionId}`} name="meetingAt" type="datetime-local" />
        </Field>
      )}
      {(needsNote || options.length > 0) && (
        <Field
          label={needsNote ? "Note or reason" : "Note (optional)"}
          htmlFor={`note-${introductionId}`}
          hint={needsNote ? `Required to ${options.filter(requiresNote).map((s) => ACTION_LABEL[s]!.toLowerCase()).join(" or ")}. The other party sees it.` : undefined}
        >
          <Textarea id={`note-${introductionId}`} name="note" className="min-h-16" maxLength={2000} />
        </Field>
      )}
      <div className="flex flex-wrap gap-2">
        {options.map((to) => (
          <Button
            key={to}
            type="submit"
            name="to"
            value={to}
            variant={NEGATIVE.has(to) || to === "disputed" ? "danger" : to === options.find((o) => !NEGATIVE.has(o) && o !== "disputed") ? "primary" : "secondary"}
          >
            {ACTION_LABEL[to]}
          </Button>
        ))}
      </div>
    </ActionForm>
  );
}

export function DealStagePanel({ introductionId, area, status, stage }: {
  introductionId: string; area: "company" | "admin"; status: IntroductionStatus; stage: DealStage;
}) {
  const options = nextDealStages(status, stage, area);
  if (!options.length) return null;
  return (
    <ActionForm action={dealStageAction} hidden={{ introductionId, area }} className="flex flex-wrap items-center gap-2 space-y-0">
      {options.map((to) => (
        <Button key={to} type="submit" name="to" value={to} variant={to === "closed_lost" ? "secondary" : "primary"} size="sm">
          {to === "opportunity_created" ? "Create opportunity" : `Mark ${DEAL_LABEL[to].toLowerCase()}`}
        </Button>
      ))}
    </ActionForm>
  );
}
