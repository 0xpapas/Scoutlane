import { CtaBand, EconomicsExample, PublicHero, Section } from "@/components/public/sections";
import { ButtonLink } from "@/components/ui/button";
import { brand } from "@/config/brand";
import { DEFAULT_FEE_SCHEDULE, formatBps } from "@/lib/domain/money";

export const metadata = { title: "Pricing" };

export default function Pricing() {
  const fee = formatBps(DEFAULT_FEE_SCHEDULE.platformFeeBps);
  return (
    <>
      <PublicHero
        eyebrow="Pricing"
        title="No subscription. A transparent fee on outcomes."
        body={`Companies set the reward for each qualified meeting and, optionally, a closed-deal bonus. ${brand.name} keeps ${fee} of each payable event. Nothing is owed for introductions that don't lead to a verified meeting.`}
      />
      <Section title="Example: one qualified meeting">
        <div className="grid gap-6 lg:grid-cols-2">
          <EconomicsExample />
          <dl className="space-y-4 text-[13px]">
            {[
              ["When is a reward owed?", "Only after the meeting took place, the company confirmed it and our team verified it met the campaign's criteria."],
              ["Can spending run over?", "No. Each campaign has a budget and an introduction cap. Approvals stop when either is reached."],
              ["What about closed deals?", `If you offer a closed-deal bonus, it's paid when you mark the opportunity won, with the same ${fee} fee.`],
              ["Are payments live?", "Not yet. During this development phase every payment is simulated in a ledger and approved manually."],
            ].map(([q, a]) => (
              <div key={q}><dt className="font-medium">{q}</dt><dd className="mt-0.5 text-fg-muted">{a}</dd></div>
            ))}
          </dl>
        </div>
      </Section>
      <Section title="Coming later" description="Options we expect to offer once the core marketplace is proven.">
        <ul className="grid gap-2 text-[13px] text-fg-muted sm:grid-cols-2 lg:grid-cols-3">
          {["Enterprise plans with volume pricing", "Managed campaigns run by our team", "CRM integrations", "Advanced analytics", "Featured campaign listings", `Premium ${brand.scoutTerm} membership`].map((x) => (
            <li key={x} className="rounded-md border bg-surface px-3 py-2">{x}</li>
          ))}
        </ul>
      </Section>
      <CtaBand title="Talk to us about a first campaign" body="We'll help you set rewards that attract the right introductions.">
        <ButtonLink href="/sign-up?as=company" variant="primary">Get started</ButtonLink>
      </CtaBand>
    </>
  );
}
