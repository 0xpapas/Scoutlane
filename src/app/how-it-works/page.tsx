import { CtaBand, NumberedSteps, PublicHero, Safeguards, Section } from "@/components/public/sections";
import { ButtonLink } from "@/components/ui/button";
import { brand } from "@/config/brand";
import { MAIN_PATH, STATUS_LABEL } from "@/lib/domain/introduction-status";

export const metadata = { title: "How it works" };

const EXPLAIN: Record<string, string> = {
  proposed: `A ${brand.scoutTerm} proposes someone they know, with the relationship and why it's relevant now.`,
  under_review: "The company reviews the role, company and context. It can't see who the person is yet.",
  approved: "The company opts in. One meeting reward is reserved from its budget.",
  consent_confirmed: "The prospect gets an email, confirms the relationship and agrees to be introduced.",
  introduction_made: `The ${brand.scoutTerm} sends a personal introduction to both sides.`,
  meeting_scheduled: "A time is agreed and recorded.",
  meeting_completed: "The company confirms the meeting took place.",
  qualification_verified: `${brand.name} checks the meeting met the campaign's criteria.`,
  reward_approved: "The reward is approved for payout.",
  reward_paid: `The ${brand.scoutTerm} is paid. If the deal later closes, any bonus follows the same approval path.`,
};

export default function HowItWorks() {
  return (
    <>
      <PublicHero
        eyebrow="How it works"
        title="Ten verified steps from a relationship to a paid meeting"
        body={`Every introduction on ${brand.name} follows the same path. Each step is time-stamped, attributed and visible to the people involved.`}
      />
      <Section title="The introduction lifecycle">
        <ol className="divide-y rounded-lg border bg-surface">
          {MAIN_PATH.map((s, k) => (
            <li key={s} className="grid grid-cols-[2.5rem_1fr] gap-3 px-4 py-3 sm:grid-cols-[2.5rem_14rem_1fr]">
              <span className="font-mono text-[12px] text-fg-subtle">{String(k + 1).padStart(2, "0")}</span>
              <span className="text-[13.5px] font-medium">{STATUS_LABEL[s]}</span>
              <span className="col-start-2 text-[13px] text-fg-muted sm:col-start-3">{EXPLAIN[s]}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-[12.5px] text-fg-muted">
          An introduction can also end as rejected, duplicate, withdrawn, canceled or no-show. Either side can dispute an outcome; our team reviews every dispute.
        </p>
      </Section>
      <Section title="After the meeting" description="Sales cycles take months, so the meeting reward never waits for the deal. Companies track opportunities separately, and campaigns can offer a closed-deal bonus.">
        <NumberedSteps steps={[
          { title: "Opportunity created", body: "The company records a sales opportunity from the meeting." },
          { title: "Closed won or lost", body: "The outcome is recorded against the introduction." },
          { title: "Bonus approved", body: "If the campaign offers a closed-deal bonus, it's reviewed and approved." },
          { title: "Bonus paid", body: `The ${brand.scoutTerm} is paid the bonus, minus the same transparent fee.` },
        ]} />
      </Section>
      <Section title="Safeguards"><Safeguards /></Section>
      <CtaBand title="See it with real campaigns" body="Browse the marketplace or open the demo workspaces from the menu.">
        <ButtonLink href="/campaigns" variant="primary">Browse campaigns</ButtonLink>
      </CtaBand>
    </>
  );
}
