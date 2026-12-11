import { CtaBand, EconomicsExample, NumberedSteps, PublicHero, Section } from "@/components/public/sections";
import { ButtonLink } from "@/components/ui/button";
import { brand } from "@/config/brand";

export const metadata = { title: "For companies" };

const POINTS = [
  { title: "Pay for outcomes", body: "No retainer, no seat licences. You pay a fixed reward only for verified meetings, plus an optional bonus when a deal closes." },
  { title: "Warm, consented meetings", body: "Every prospect has confirmed the relationship and agreed to meet before you see their details." },
  { title: "You stay in control", body: "Approve or reject every introduction with a documented reason. Set budgets and caps that can't be exceeded." },
  { title: "Protect your pipeline", body: "Upload existing customers and open opportunities privately. Matching introductions are flagged automatically." },
  { title: "Built for sales teams", body: "Invite account executives and RevOps, track meetings and opportunities, and see spend by campaign." },
  { title: "Targeted or broad", body: "Name specific target accounts, or describe your ideal customer and let the right people find you." },
];

export default function ForCompanies() {
  return (
    <>
      <PublicHero
        eyebrow="For companies"
        title="Meet the decision-makers your outbound can't reach"
        body={`Publish a campaign describing who you want to meet. Experienced ${brand.scoutTermPlural.toLowerCase()} who already know those people propose introductions. You approve, the prospect agrees, and you pay only when the meeting happens.`}
      >
        <ButtonLink href="/sign-up?as=company" variant="primary" size="lg">Create a company account</ButtonLink>
        <ButtonLink href="/company" size="lg">Open the demo workspace</ButtonLink>
      </PublicHero>
      <Section title="Why companies use it">
        <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          {POINTS.map((p) => (
            <li key={p.title}><div className="text-[14px] font-medium">{p.title}</div><p className="mt-0.5 text-[13px] text-fg-muted">{p.body}</p></li>
          ))}
        </ul>
      </Section>
      <Section title="Launching a campaign">
        <NumberedSteps steps={[
          { title: "Verify your company", body: "We confirm your company and domain before your first campaign goes live." },
          { title: "Describe your customer", body: "Industries, company size, markets, titles, target accounts and what qualifies." },
          { title: "Set rewards and budget", body: "A fixed meeting reward, an optional closed-deal bonus, a cap and a budget." },
          { title: "Review introductions", body: "Approve the ones that fit. We verify meetings before any reward is owed." },
        ]} />
      </Section>
      <Section title="What a meeting costs" description="You choose the reward. The platform fee is included, not added on top.">
        <div className="max-w-md"><EconomicsExample /></div>
      </Section>
      <CtaBand title="Ready to try one campaign?" body="Start with ten meetings. You can pause or close a campaign at any time.">
        <ButtonLink href="/sign-up?as=company" variant="primary">Get started</ButtonLink>
        <ButtonLink href="/pricing">See pricing</ButtonLink>
      </CtaBand>
    </>
  );
}
