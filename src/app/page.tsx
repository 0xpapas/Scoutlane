import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Money, VerifiedMark } from "@/components/ui/misc";
import { computeSplit } from "@/lib/domain/money";
import { SECTOR_LABEL } from "@/lib/domain/sectors";
import { getMarketplaceStats, listPublishedBounties } from "@/server/queries";

const example = computeSplit(2_000_000);

const steps = [
  ["01", "Employer posts a bounty", "A fixed amount for a specific role, reviewed by our team before it goes live."],
  ["02", "Scouts introduce candidates", "Engineers, operators and recruiters submit people they know. Each candidate confirms consent first."],
  ["03", "Hire, guarantee, payout", "The scout is paid after the hire completes the guarantee period. No fee if nobody is hired."],
] as const;

const safeguards = [
  ["Consent first", "Employers see nothing about a candidate until the candidate confirms by email. Consent can be withdrawn at any time."],
  ["Clear attribution", "The first scout to submit someone to an employer owns that introduction for 180 days. Duplicates are detected automatically."],
  ["Verified on both sides", "Companies and scouts are reviewed before they can post or submit. Every decision is audit-logged."],
] as const;

export default async function Landing() {
  const [bounties, stats] = await Promise.all([listPublishedBounties(), getMarketplaceStats()]);
  const top = [...bounties].sort((a, b) => b.scoutRewardCents - a.scoutRewardCents).slice(0, 5);

  return (
    <main className="flex-1">
      <section className="mx-auto grid max-w-7xl gap-10 px-4 pb-14 pt-14 sm:px-6 lg:grid-cols-[1fr_520px] lg:pt-20">
        <div className="max-w-xl">
          <p className="font-mono text-[12px] text-accent">Hiring bounties for technical roles</p>
          <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight sm:text-[34px]">
            Pay for hires, not for agencies.
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-fg-muted">
            Companies post fixed bounties for open roles. Engineers, operators and independent recruiters introduce
            people they know, and get paid when those people are hired and stay.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <ButtonLink href="/bounties" variant="primary" size="lg">Browse bounties</ButtonLink>
            <ButtonLink href="/sign-up" size="lg">Post a bounty</ButtonLink>
          </div>
          <dl className="mt-8 grid max-w-md grid-cols-3 gap-4 border-t pt-5">
            <div><dt className="text-[12px] text-fg-muted">Live bounties</dt><dd className="font-mono text-lg">{stats.liveBounties}</dd></div>
            <div><dt className="text-[12px] text-fg-muted">Open value</dt><dd><Money cents={stats.openValueCents} compact className="text-lg" /></dd></div>
            <div><dt className="text-[12px] text-fg-muted">Median reward</dt><dd><Money cents={stats.medianRewardCents} className="text-lg" /></dd></div>
          </dl>
        </div>

        <div className="rounded-lg border bg-surface">
          <div className="flex items-center justify-between border-b px-4 py-2.5 text-[12px]">
            <span className="font-medium">Highest rewards right now</span>
            <Link href="/bounties" className="text-fg-muted hover:text-fg">View all →</Link>
          </div>
          <ul className="divide-y">
            {top.map((b) => (
              <li key={b.id}>
                <Link href={`/bounties/${b.id}`} className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-surface-2/60">
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-medium">{b.title}</div>
                    <div className="flex items-center gap-1 text-[12px] text-fg-muted">{b.org.name}<VerifiedMark verified={b.org.verification === "verified"} /> · {SECTOR_LABEL[b.sector]}</div>
                  </div>
                  <Money cents={b.scoutRewardCents} className="text-[14px] text-accent" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-y bg-surface">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_340px]">
          <ol className="grid gap-6 sm:grid-cols-3">
            {steps.map(([n, title, body]) => (
              <li key={n}>
                <div className="font-mono text-[12px] text-fg-subtle">{n}</div>
                <h2 className="mt-1 text-[14px] font-semibold">{title}</h2>
                <p className="mt-1 text-[13px] text-fg-muted">{body}</p>
              </li>
            ))}
          </ol>
          <div className="rounded-lg border bg-bg p-4">
            <div className="text-[12px] font-medium">Example: Senior Software Engineer</div>
            <dl className="mt-3 space-y-1.5 text-[13px]">
              <div className="flex justify-between"><dt className="text-fg-muted">Employer bounty</dt><dd><Money cents={example.bountyCents} /></dd></div>
              <div className="flex justify-between"><dt className="text-fg-muted">Scout reward</dt><dd><Money cents={example.scoutRewardCents} className="text-accent" /></dd></div>
              <div className="flex justify-between border-t pt-1.5"><dt className="text-fg-muted">Platform fee</dt><dd><Money cents={example.platformFeeCents} /></dd></div>
            </dl>
            <p className="mt-3 text-[12px] text-fg-subtle">Payable after a 90-day guarantee period.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-12 sm:grid-cols-3 sm:px-6">
        {safeguards.map(([title, body]) => (
          <div key={title}>
            <h2 className="text-[14px] font-semibold">{title}</h2>
            <p className="mt-1 text-[13px] text-fg-muted">{body}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
