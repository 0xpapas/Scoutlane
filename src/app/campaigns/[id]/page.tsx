import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Avatar, CampaignStatusBadge, Label, Meter, Money, PageSkeleton, Tags, VerifiedMark } from "@/components/ui/misc";
import { brand } from "@/config/brand";
import { COMPANY_SIZES, INDUSTRIES, PERSONAS, REGIONS } from "@/lib/domain/industries";
import { formatBps } from "@/lib/domain/money";
import { daysUntil, formatDate } from "@/lib/utils";
import { getCampaign } from "@/server/queries";

export const metadata = { title: "Campaign" };

export default function CampaignPage({ params }: PageProps<"/campaigns/[id]">) {
  return (
    <Container>
      <Suspense fallback={<PageSkeleton />}>
        <CampaignDetail params={params} />
      </Suspense>
    </Container>
  );
}

async function CampaignDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await getCampaign(id);
  if (!c) notFound();
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0 space-y-5">
        <div>
          <Link href={`/companies/${c.org.slug}`} className="flex items-center gap-2 text-[13px] text-fg-muted hover:text-fg">
            <Avatar name={c.org.name} className="size-6 text-[10px]" /> {c.org.name} <VerifiedMark verified={c.org.verification === "verified"} />
          </Link>
          <h1 className="mt-2 text-xl font-semibold tracking-tight">{c.title}</h1>
          <p className="mt-1 text-[14px] text-fg-muted">{c.summary}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <CampaignStatusBadge status={c.status} />
            <Badge tone="outline">{c.campaignType === "account_list" ? "Target account list" : "Ideal customer profile"}</Badge>
            <Badge tone="outline">Closes {formatDate(c.expiresAt)}</Badge>
          </div>
        </div>

        <Card>
          <CardHeader title="What they sell" />
          <CardBody><p className="text-[13.5px] leading-relaxed">{c.productOverview}</p></CardBody>
        </Card>

        <Card>
          <CardHeader title="Who they want to meet" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <div><Label>Decision-makers</Label><Tags className="mt-1.5" items={c.targetTitles} /></div>
            <div><Label>Industries</Label><Tags className="mt-1.5" items={c.targetIndustries.map((x) => INDUSTRIES[x])} /></div>
            <div><Label>Company size</Label><Tags className="mt-1.5" items={c.targetCompanySizes.map((x) => COMPANY_SIZES[x])} /></div>
            <div><Label>Markets</Label><Tags className="mt-1.5" items={c.targetRegions.map((x) => REGIONS[x])} /></div>
            {c.targetPersonas.length > 0 && <div><Label>Seniority</Label><Tags className="mt-1.5" items={c.targetPersonas.map((x) => PERSONAS[x])} /></div>}
          </CardBody>
        </Card>

        {c.targetAccounts.length > 0 && (
          <Card>
            <CardHeader title="Target accounts" description="Only introductions to people at these companies qualify." />
            <CardBody>
              <ul className="grid gap-x-6 gap-y-1.5 text-[13px] sm:grid-cols-2">
                {c.targetAccounts.map((a) => <li key={a.domain} className="flex justify-between gap-2"><span>{a.name}</span><span className="font-mono text-[12px] text-fg-subtle">{a.domain}</span></li>)}
              </ul>
            </CardBody>
          </Card>
        )}

        <Card>
          <CardHeader title="What counts as a qualified meeting" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Qualifies when</Label>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[13px]">{c.qualificationCriteria.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            {c.disqualificationCriteria.length > 0 && (
              <div>
                <Label>Doesn&apos;t qualify</Label>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[13px] text-fg-muted">{c.disqualificationCriteria.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-16 lg:self-start">
        <Card>
          <CardBody className="space-y-3">
            <div>
              <Label>{brand.scoutTerm} reward per qualified meeting</Label>
              <Money cents={c.scoutMeetingRewardCents} className="mt-1 block text-2xl font-medium" />
              <p className="text-[12px] text-fg-subtle">Company pays <Money cents={c.meetingBountyCents} />, including the {formatBps(c.platformFeeBps)} platform fee.</p>
            </div>
            {c.scoutDealRewardCents && (
              <div className="border-t pt-3">
                <Label>Closed-deal bonus</Label>
                <Money cents={c.scoutDealRewardCents} className="mt-1 block text-lg" />
              </div>
            )}
            <div className="border-t pt-3">
              <div className="flex justify-between text-[12.5px]"><span className="text-fg-muted">Remaining introductions</span><span className="font-mono tabular">{c.capacity.remainingSlots} of {c.maxIntroductions}</span></div>
              <Meter className="mt-1.5" value={c.capacity.committed} max={c.maxIntroductions} label="Introductions used" />
              <p className="mt-1.5 text-[12px] text-fg-subtle">Closes {daysUntil(c.expiresAt)} · up to {c.maxActivePerScout} active introductions per {brand.scoutTerm}</p>
            </div>
            {c.accepting ? (
              <ButtonLink href={`/campaigns/${c.id}/introduce`} variant="primary" className="w-full">Propose an introduction</ButtonLink>
            ) : (
              <p className="rounded-md bg-surface-2 px-3 py-2 text-[12.5px] text-fg-muted">This campaign isn&apos;t accepting introductions right now.</p>
            )}
          </CardBody>
        </Card>
        <p className="px-1 text-[12px] text-fg-subtle">
          Rewards are paid only for real relationships. The prospect confirms how they know you before the company sees their details.
        </p>
      </aside>
    </div>
  );
}
