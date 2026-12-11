import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { ProgressSteps } from "@/components/dashboard/progress-steps";
import { ReportForm } from "@/components/dashboard/report-form";
import { Timeline } from "@/components/dashboard/timeline";
import { TransitionPanel } from "@/components/dashboard/transition-panel";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { DealBadge, Label, Money, PageSkeleton, StatusBadge } from "@/components/ui/misc";
import { COMPANY_SIZES, INDUSTRIES, RELATIONSHIPS } from "@/lib/domain/industries";
import { formatDate, formatDateTime } from "@/lib/utils";
import { getScoutIntroduction } from "@/server/queries";

export const metadata = { title: "Introduction" };

export default function ScoutIntroductionPage({ params, searchParams }: PageProps<"/scout/introductions/[id]">) {
  return <Suspense fallback={<PageSkeleton />}><Body params={params} searchParams={searchParams} /></Suspense>;
}

async function Body({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const i = await getScoutIntroduction(id);
  if (!i) notFound();
  return (
    <div className="space-y-5">
      {sp.new && (
        <p role="status" className="rounded-md border border-border-strong bg-surface px-3 py-2 text-[13px] text-fg">
          Introduction proposed. {i.campaign.org.name} will review it; you&apos;ll be notified of every change.
        </p>
      )}
      <PageHeader
        eyebrow={<Link href="/scout/introductions" className="hover:text-fg">← My introductions</Link>}
        title={`${i.prospect.fullName} → ${i.campaign.org.name}`}
        description={`${i.prospectTitle} at ${i.prospectCompany} · ${i.campaign.title}`}
        actions={<><StatusBadge status={i.status} /><DealBadge stage={i.dealStage} /></>}
      />
      <Card><CardBody><ProgressSteps status={i.status} reached={i.history.map((h) => h.to)} /></CardBody></Card>

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Your next step" />
            <CardBody className="space-y-3">
              {i.status === "approved" && i.consent === "requested" && (
                <div className="rounded-md bg-info-soft px-3 py-2 text-[12.5px] text-info">
                  {i.campaign.org.name} approved. {i.prospect.fullName.split(" ")[0]} has been sent a confirmation link.{" "}
                  <Link href={`/consent/${i.id}`} className="font-medium underline">Open the prospect&apos;s page (demo)</Link>
                </div>
              )}
              {i.meetingAt && ["meeting_scheduled", "meeting_canceled"].includes(i.status) && (
                <p className="text-[13px]">Meeting: <span className="font-medium">{formatDateTime(i.meetingAt)}</span></p>
              )}
              {i.rejectionReason && ["rejected", "duplicate"].includes(i.status) && (
                <p className="text-[13px]"><span className="text-fg-muted">Reason given: </span>{i.rejectionReason}</p>
              )}
              <TransitionPanel introductionId={i.id} area="scout" status={i.status} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Prospect" description="Visible to the company only after the prospect confirms." />
            <CardBody className="grid gap-3 text-[13px] sm:grid-cols-2">
              <div><Label>Name</Label>{i.prospect.fullName}</div>
              <div><Label>Email</Label><span className="font-mono text-[12.5px]">{i.prospect.email}</span></div>
              <div><Label>Company</Label>{i.prospect.companyName} · {COMPANY_SIZES[i.prospect.companySize]}</div>
              <div><Label>Industry</Label>{INDUSTRIES[i.prospect.industry]}</div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="What you told the company" />
            <CardBody className="space-y-3 text-[13px]">
              <div><Label>Relationship</Label>{RELATIONSHIPS[i.relationship]} · {i.relationshipYears} years<p className="mt-1 text-fg-muted">{i.relationshipContext}</p></div>
              <div><Label>Why now</Label><p className="text-fg-muted">{i.relevanceNote}</p></div>
              {i.hasConflict && <div><Label>Conflict disclosed</Label><p className="text-fg-muted">{i.conflictDetails}</p></div>}
            </CardBody>
          </Card>
          <ReportForm introductionId={i.id} area="scout" />
        </div>
        <div className="space-y-5">
          <Card>
            <CardHeader title="Reward" />
            <CardBody className="space-y-2 text-[13px]">
              <div className="flex justify-between"><span className="text-fg-muted">Qualified meeting</span><Money cents={i.campaign.scoutMeetingRewardCents} /></div>
              {i.campaign.scoutDealRewardCents && <div className="flex justify-between"><span className="text-fg-muted">Closed-deal bonus</span><Money cents={i.campaign.scoutDealRewardCents} /></div>}
              {i.earnings.length > 0 && (
                <div className="space-y-1 border-t pt-2">
                  {i.earnings.map((l) => (
                    <div key={l.id} className="flex items-center justify-between"><span>{l.memo}</span><span className="flex items-center gap-2"><Badge tone={l.status === "paid" ? "success" : "neutral"}>{l.status}</Badge><Money cents={l.amountCents} /></span></div>
                  ))}
                </div>
              )}
              <p className="text-[12px] text-fg-subtle">You own this introduction at {i.campaign.org.name} until {formatDate(i.ownershipExpiresAt)}.</p>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="History" />
            <CardBody><Timeline events={i.history} /></CardBody>
          </Card>
          <ButtonLink href={`/campaigns/${i.campaignId}`} className="w-full">View campaign</ButtonLink>
        </div>
      </div>
    </div>
  );
}
