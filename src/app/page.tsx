import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { CtaBand, EconomicsExample, NumberedSteps, Safeguards, Section } from "@/components/public/sections";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Avatar, Money, Skeleton, VerifiedMark } from "@/components/ui/misc";
import { brand } from "@/config/brand";
import { getMarketplaceStats, listActiveCampaigns } from "@/server/queries";

export default function Home() {
  return (
    <>
      <section className="border-b bg-grid">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:py-28">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-fg-muted">
              <span className="size-1.5 rounded-full bg-fg" aria-hidden /> Pay-per-meeting B2B introductions
            </div>
            <h1 className="mt-6 text-4xl font-semibold tracking-tighter sm:text-6xl">{brand.tagline}</h1>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-fg-muted">
              {brand.name} connects B2B companies with experienced professionals who make genuine introductions to the
              decision-makers they already know. Companies pay only for qualified meetings that actually happen.
            </p>
            <div className="mt-8 flex flex-wrap gap-2">
              <ButtonLink href="/for-companies" variant="primary" size="lg">Launch a campaign</ButtonLink>
              <ButtonLink href="/for-scouts" size="lg">Become a {brand.scoutTerm}</ButtonLink>
            </div>
            <p className="mt-8 font-mono text-[11.5px] text-fg-subtle">
              Not a contact database, not an outsourced SDR team. Every introduction is consented to by the person being introduced.
            </p>
          </div>
          <IntroductionPreview />
        </div>
      </section>

      <Suspense fallback={<div className="mx-auto h-20 max-w-7xl px-6 py-6"><Skeleton className="h-full" /></div>}>
        <Stats />
      </Suspense>

      <Section eyebrow="How it works" title="A warm introduction, start to finish" description="Every introduction follows the same verified path. Nobody is paid for a name on a list.">
        <NumberedSteps steps={[
          { title: "Company publishes a campaign", body: "Ideal customers, target accounts, decision-maker titles, what qualifies, and a fixed reward per meeting." },
          { title: `${brand.scoutTerm} proposes someone they know`, body: "With the relationship, the reason it's relevant now, and any conflicts disclosed." },
          { title: "Both sides opt in", body: "The company approves, then the prospect confirms. Only then are names and contact details shared." },
          { title: "Meeting happens, reward is paid", body: "Once the meeting is confirmed and verified, the reward is released. Optional bonus if the deal closes." },
        ]} />
        <div className="mt-4"><Link href="/how-it-works" className="inline-flex items-center gap-1 text-[13px] text-fg-muted hover:text-fg">The full process <ArrowRight className="size-3.5" /></Link></div>
      </Section>

      <Suspense fallback={<div className="mx-auto max-w-7xl px-6"><Skeleton className="h-48" /></div>}>
        <FeaturedCampaigns />
      </Suspense>

      <Section eyebrow="Marketplace integrity" title="Built for genuine introductions, not lead generation" description="The rules are enforced in the product and in the database, not just in our terms.">
        <Safeguards />
      </Section>

      <Section eyebrow="Transparent economics" title="One fee, shown on every campaign" description="Companies set the reward. The platform fee is included and visible to both sides.">
        <div className="max-w-md"><EconomicsExample /></div>
      </Section>

      <CtaBand title="Start with one campaign" body="Most companies begin with a single, narrowly targeted campaign and a budget for ten meetings.">
        <ButtonLink href="/sign-up?as=company" variant="primary">Create a company account</ButtonLink>
        <ButtonLink href="/campaigns">Browse campaigns</ButtonLink>
      </CtaBand>
    </>
  );
}

async function Stats() {
  const s = await getMarketplaceStats();
  const items = [
    { label: "Active campaigns", value: s.activeCampaigns },
    { label: "Median meeting reward", value: <Money cents={s.medianMeetingRewardCents} /> },
    { label: `Verified ${brand.scoutTermPlural.toLowerCase()}`, value: s.verifiedScouts },
    { label: "Meetings held", value: s.meetingsHeld },
  ];
  return (
    <div className="border-b">
      <dl className="mx-auto grid max-w-7xl grid-cols-2 divide-x px-4 sm:px-6 lg:grid-cols-4">
        {items.map((i) => (
          <div key={i.label} className="px-4 py-6 first:pl-0">
            <dt className="eyebrow">{i.label}</dt>
            <dd className="mt-2 font-mono text-2xl tabular">{i.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

async function FeaturedCampaigns() {
  const campaigns = (await listActiveCampaigns()).sort((a, b) => b.scoutMeetingRewardCents - a.scoutMeetingRewardCents).slice(0, 3);
  return (
    <Section eyebrow="Live campaigns" title="Companies looking for introductions now">
      <ul className="grid gap-3 md:grid-cols-3">
        {campaigns.map((c) => (
          <li key={c.id} className="flex flex-col rounded-lg border bg-surface p-5 transition-colors hover:border-border-strong">
            <div className="flex items-center gap-2 text-[12.5px] text-fg-muted">
              <Avatar name={c.org.name} className="size-6 text-[10px]" /> {c.org.name} <VerifiedMark verified />
            </div>
            <Link href={`/campaigns/${c.id}`} className="mt-2 text-[14px] font-medium leading-snug hover:underline">{c.title}</Link>
            <div className="mt-2 flex flex-wrap gap-1">{c.targetTitles.slice(0, 2).map((t) => <Badge key={t} tone="outline">{t}</Badge>)}</div>
            <div className="mt-auto flex items-baseline justify-between pt-4">
              <span className="text-[12px] text-fg-subtle">per qualified meeting</span>
              <Money cents={c.scoutMeetingRewardCents} className="text-[15px] font-medium" />
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4"><ButtonLink href="/campaigns">See all campaigns</ButtonLink></div>
    </Section>
  );
}

/** A product-accurate preview of one introduction moving through the double opt-in. */
function IntroductionPreview() {
  const steps = [
    { label: "Proposed by Mara O.", detail: "Former VP Customer Operations · knows the prospect 9 years", done: true },
    { label: "Approved by Cadence Voice", detail: "Reserved from campaign budget", done: true },
    { label: "Prospect confirmed", detail: "Confirmed the relationship and agreed to meet", done: true },
    { label: "Meeting completed", detail: `Confirmed by the company, verified by ${brand.name}`, done: true },
    { label: "Reward paid", detail: "$600 to the Scout · $150 platform fee", done: false },
  ];
  return (
    <div className="rounded-xl border bg-surface/80 p-6 shadow-2xl shadow-black/40 backdrop-blur" aria-label="Example introduction">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[12px] text-fg-subtle">Introduction · Cadence Voice</div>
          <div className="mt-0.5 text-[14px] font-medium">Head of Contact Center Operations</div>
          <div className="text-[12.5px] text-fg-muted">Granite State Insurance · 5,001+ employees</div>
        </div>
        <Money cents={75_000} className="text-[15px] font-medium" />
      </div>
      <ol className="mt-5 space-y-3">
        {steps.map((s) => (
          <li key={s.label} className="grid grid-cols-[14px_1fr] gap-3">
            <span className={`mt-1 size-2.5 rounded-full ${s.done ? "bg-fg shadow-[0_0_0_3px_var(--surface-2)]" : "border border-border-strong"}`} aria-hidden />
            <div>
              <div className={`text-[13px] ${s.done ? "" : "text-fg-muted"}`}>{s.label}</div>
              <div className="text-[12px] text-fg-subtle">{s.detail}</div>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-5 border-t pt-3 text-[11.5px] text-fg-subtle">Illustration using fictional data.</p>
    </div>
  );
}
