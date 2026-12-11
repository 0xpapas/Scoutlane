import { CtaBand, NumberedSteps, PublicHero, Section } from "@/components/public/sections";
import { ButtonLink } from "@/components/ui/button";
import { brand } from "@/config/brand";

export const metadata = { title: `For ${brand.scoutTermPlural}` };

export default function ForScouts() {
  return (
    <>
      <PublicHero
        eyebrow={`For ${brand.scoutTermPlural}`}
        title="Get rewarded for the introductions you'd make anyway"
        body={`Former executives, consultants, founders, advisors and salespeople use ${brand.name} to connect people they know with products that solve their problems, and are paid when the meeting happens.`}
      >
        <ButtonLink href="/sign-up?as=scout" variant="primary" size="lg">Apply to become a {brand.scoutTerm}</ButtonLink>
        <ButtonLink href="/scout" size="lg">Open the demo workspace</ButtonLink>
      </PublicHero>
      <Section title="How you earn">
        <NumberedSteps steps={[
          { title: "Get verified", body: "Tell us about your career and where your network is strongest. We verify every Scout." },
          { title: "Find a fit", body: "Browse campaigns by industry, reward and the decision-makers each company wants to meet." },
          { title: "Propose an introduction", body: "Only people you actually know, who've said they're open to it. Explain the relationship and the timing." },
          { title: "Get paid", body: "When the meeting happens and is verified, your reward is released. Some campaigns pay a bonus if the deal closes." },
        ]} />
      </Section>
      <Section title="What we expect" description="These rules protect your reputation as much as ours.">
        <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {[
            ["Real relationships only", "No lists, scraped contacts or cold outreach. Prospects confirm how they know you."],
            ["Ask first", "Only propose people who've said they're open to hearing about it."],
            ["Disclose everything", "Prospects are told you may be rewarded. Disclose any conflict of interest."],
            ["Respect your employer's rules", "Confirm that referral rewards are allowed where you work."],
          ].map(([t, b]) => (
            <li key={t}><div className="text-[14px] font-medium">{t}</div><p className="mt-0.5 text-[13px] text-fg-muted">{b}</p></li>
          ))}
        </ul>
      </Section>
      <CtaBand title="Your network is your advantage" body="Applications are reviewed by our team, usually within two business days.">
        <ButtonLink href="/sign-up?as=scout" variant="primary">Apply now</ButtonLink>
        <ButtonLink href="/campaigns">Browse campaigns</ButtonLink>
      </CtaBand>
    </>
  );
}
