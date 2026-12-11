import { Bookmark, CalendarClock, Clock3, ShieldCheck, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Money, VerifiedMark } from "@/components/ui/misc";
import { SECTOR_LABEL, SENIORITY_LABEL, WORK_MODE_LABEL } from "@/lib/domain/sectors";
import { formatDate } from "@/lib/utils";
import { getBounty } from "@/server/queries";

export default function BountyPage({ params }: PageProps<"/bounties/[id]">) {
  return (
    <Suspense fallback={<Container><div className="h-64 animate-pulse rounded-lg bg-surface-2" /></Container>}>
      <BountyDetail params={params} />
    </Suspense>
  );
}

async function BountyDetail({ params }: { params: PageProps<"/bounties/[id]">["params"] }) {
  const { id } = await params;
  const b = await getBounty(id);
  if (!b) notFound();
  const salary = `${(b.salaryMinCents / 100_000).toFixed(0)}k–${(b.salaryMaxCents / 100_000).toFixed(0)}k USD`;

  return (
    <Container>
      <nav aria-label="Breadcrumb" className="mb-3 text-[12.5px] text-fg-muted">
        <Link href="/bounties" className="hover:text-fg">Bounties</Link> <span aria-hidden>/</span> <span className="font-mono">{b.id}</span>
      </nav>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <article className="min-w-0 space-y-6">
          <header>
            <Link href={`/companies/${b.org.slug}`} className="inline-flex items-center gap-1.5 text-[13px] font-medium hover:underline">
              {b.org.name} <VerifiedMark verified={b.org.verification === "verified"} />
            </Link>
            <h1 className="mt-1 text-xl font-semibold tracking-tight">{b.title}</h1>
            <p className="mt-1 text-[13.5px] text-fg-muted">{b.summary}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge tone="outline">{SECTOR_LABEL[b.sector]}</Badge>
              <Badge tone="outline">{SENIORITY_LABEL[b.seniority]}</Badge>
              <Badge tone="outline">{WORK_MODE_LABEL[b.workMode]} · {b.locations.join(", ")}</Badge>
              <Badge tone="outline">{salary}</Badge>
            </div>
          </header>

          <section>
            <h2 className="mb-1.5 text-[13px] font-semibold">About the role</h2>
            <p className="max-w-prose text-[13.5px] leading-relaxed text-fg-muted">{b.description}</p>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div>
              <h2 className="mb-1.5 text-[13px] font-semibold">Must have</h2>
              <ul className="space-y-1 text-[13px]">
                {b.mustHave.map((m) => <li key={m} className="flex gap-2"><span className="mt-2 size-1 shrink-0 rounded-full bg-accent" />{m}</li>)}
              </ul>
            </div>
            <div>
              <h2 className="mb-1.5 text-[13px] font-semibold">Nice to have</h2>
              <ul className="space-y-1 text-[13px] text-fg-muted">
                {b.niceToHave.map((m) => <li key={m} className="flex gap-2"><span className="mt-2 size-1 shrink-0 rounded-full bg-border-strong" />{m}</li>)}
              </ul>
            </div>
          </section>

          <section>
            <h2 className="mb-1.5 text-[13px] font-semibold">Skills</h2>
            <div className="flex flex-wrap gap-1.5">{b.skills.map((s) => <Badge key={s}>{s}</Badge>)}</div>
          </section>
        </article>

        <aside className="space-y-4 lg:sticky lg:top-16 lg:self-start">
          <Card>
            <CardBody className="space-y-3">
              <div>
                <div className="text-[11.5px] uppercase tracking-wide text-fg-subtle">Scout reward</div>
                <Money cents={b.scoutRewardCents} className="text-2xl font-medium text-accent" />
              </div>
              <dl className="space-y-1 border-t pt-3 font-mono text-[12px] tabular">
                <div className="flex justify-between"><dt className="font-sans text-fg-muted">Total bounty</dt><dd><Money cents={b.bountyCents} /></dd></div>
                <div className="flex justify-between"><dt className="font-sans text-fg-muted">Platform fee</dt><dd>−<Money cents={b.platformFeeCents} /></dd></div>
              </dl>
              <div className="flex gap-2">
                <ButtonLink href={`/bounties/${b.id}/submit`} variant="accent" className="flex-1">Submit a candidate</ButtonLink>
                <Button aria-label="Save bounty" size="icon"><Bookmark /></Button>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Terms" />
            <CardBody>
              <ul className="space-y-2.5 text-[12.5px]">
                <li className="flex gap-2.5"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-fg-subtle" /><span>Paid after the hire passes a <b>{b.guaranteeDays}-day</b> guarantee period.</span></li>
                <li className="flex gap-2.5"><Clock3 className="mt-0.5 size-4 shrink-0 text-fg-subtle" /><span>You own a candidate at {b.org.name} for <b>{b.ownershipWindowDays} days</b> from your first submission.</span></li>
                <li className="flex gap-2.5"><Users className="mt-0.5 size-4 shrink-0 text-fg-subtle" /><span>Candidates must confirm consent before the employer sees their details.</span></li>
                <li className="flex gap-2.5"><CalendarClock className="mt-0.5 size-4 shrink-0 text-fg-subtle" /><span>Open until {formatDate(b.closesAt)}. <span className="font-mono">{b.submissionsCount}</span> submissions, <span className="font-mono">{b.interviewingCount}</span> interviewing.</span></li>
              </ul>
            </CardBody>
          </Card>
        </aside>
      </div>
    </Container>
  );
}
