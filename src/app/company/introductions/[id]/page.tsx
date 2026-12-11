import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { ProgressSteps } from "@/components/dashboard/progress-steps";
import { ReportForm } from "@/components/dashboard/report-form";
import { Timeline } from "@/components/dashboard/timeline";
import { DealStagePanel, TransitionPanel } from "@/components/dashboard/transition-panel";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Avatar, DealBadge, Label, Money, PageSkeleton, StatusBadge, VerifiedMark } from "@/components/ui/misc";
import { COMPANY_SIZES, INDUSTRIES, RELATIONSHIPS } from "@/lib/domain/industries";
import { DEAL_ELIGIBLE } from "@/lib/domain/introduction-status";
import { formatDateTime, percent } from "@/lib/utils";
import { getCompanyIntroduction } from "@/server/queries";

export const metadata = { title: "Introduction" };

export default function CompanyIntroductionPage({ params }: PageProps<"/company/introductions/[id]">) {
  return <Suspense fallback={<PageSkeleton />}><Body params={params} /></Suspense>;
}

async function Body({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const i = await getCompanyIntroduction(id);
  if (!i) notFound();
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={<Link href="/company/inbox" className="hover:text-fg">← Introduction inbox</Link>}
        title={i.prospect ? `${i.prospect.fullName}, ${i.prospectTitle}` : i.prospectTitle}
        description={`${i.prospectCompany} · ${i.campaign.title}`}
        actions={<><StatusBadge status={i.status} /><DealBadge stage={i.dealStage} /></>}
      />
      {(i.exclusionMatch || i.duplicateOf) && (
        <div className="space-y-1 rounded-md border border-warning/30 bg-warning-soft px-3 py-2 text-[13px] text-warning">
          {i.exclusionMatch && <p>{i.prospectCompany} is on your exclusion list (existing customer, open opportunity or do-not-contact). You can reject it as a duplicate.</p>}
          {i.duplicateOf && <p>This person appears to have been introduced to you already by another Scout. The earlier introduction has priority.</p>}
        </div>
      )}
      <Card><CardBody><ProgressSteps status={i.status} reached={i.history.map((h) => h.to)} /></CardBody></Card>

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Your decision" />
            <CardBody className="space-y-3">
              {i.meetingAt && <p className="text-[13px]">Meeting: <span className="font-medium">{formatDateTime(i.meetingAt)}</span></p>}
              <TransitionPanel introductionId={i.id} area="company" status={i.status} />
              {DEAL_ELIGIBLE.has(i.status) && (
                <div className="border-t pt-3">
                  <Label>Sales outcome</Label>
                  <div className="mt-2"><DealStagePanel introductionId={i.id} area="company" status={i.status} stage={i.dealStage} /></div>
                </div>
              )}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Prospect" description={i.prospect ? "Shared after the prospect confirmed the introduction." : "Name and contact details are shared once the prospect confirms."} />
            <CardBody className="grid gap-3 text-[13px] sm:grid-cols-2">
              <div><Label>Name</Label>{i.prospect?.fullName ?? <span className="text-fg-subtle">Hidden until confirmed</span>}</div>
              <div><Label>Work email</Label>{i.prospect ? <span className="font-mono text-[12.5px]">{i.prospect.email}</span> : <span className="text-fg-subtle">Hidden until confirmed</span>}</div>
              <div><Label>Title</Label>{i.prospectTitle}</div>
              <div><Label>Company</Label>{i.prospectCompany} <span className="font-mono text-[12px] text-fg-subtle">{i.prospectCompanyDomain}</span></div>
              <div><Label>Size</Label>{COMPANY_SIZES[i.prospectCompanySize]}</div>
              <div><Label>Industry</Label>{INDUSTRIES[i.prospectIndustry]}</div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Why the Scout is introducing them" />
            <CardBody className="space-y-3 text-[13px]">
              <div><Label>Relationship</Label>{RELATIONSHIPS[i.relationship]} · {i.relationshipYears} years<p className="mt-1 text-fg-muted">{i.relationshipContext}</p></div>
              <div><Label>Why now</Label><p className="text-fg-muted">{i.relevanceNote}</p></div>
              {i.hasConflict && <div><Label>Conflict of interest disclosed</Label><p className="text-fg-muted">{i.conflictDetails}</p></div>}
            </CardBody>
          </Card>
          <ReportForm introductionId={i.id} area="company" />
        </div>
        <div className="space-y-5">
          <Card>
            <CardHeader title="Introduced by" />
            <CardBody className="space-y-2 text-[13px]">
              <Link href={`/scouts/${i.scout.handle}`} className="flex items-center gap-2 font-medium hover:underline"><Avatar name={i.scout.name} /> {i.scout.name} <VerifiedMark verified={i.scout.verification === "verified"} /></Link>
              <p className="text-fg-muted">{i.scout.headline}</p>
              <dl className="grid grid-cols-3 gap-2 border-t pt-2 text-[12px]">
                <div><dt className="text-fg-subtle">Reputation</dt><dd className="font-mono">{i.scout.reputation}</dd></div>
                <div><dt className="text-fg-subtle">Approved</dt><dd className="font-mono">{percent(i.scout.stats.approvalRate)}</dd></div>
                <div><dt className="text-fg-subtle">Meetings</dt><dd className="font-mono">{i.scout.stats.meetings}</dd></div>
              </dl>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Cost" />
            <CardBody className="space-y-1 text-[13px]">
              <div className="flex justify-between"><span className="text-fg-muted">Verified meeting</span><Money cents={i.campaign.meetingBountyCents} /></div>
              {i.campaign.dealBonusCents && <div className="flex justify-between"><span className="text-fg-muted">If closed won</span><Money cents={i.campaign.dealBonusCents} /></div>}
              <p className="pt-1 text-[12px] text-fg-subtle">Nothing is owed unless the meeting happens and is verified.</p>
            </CardBody>
          </Card>
          <Card><CardHeader title="History" /><CardBody><Timeline events={i.history} /></CardBody></Card>
        </div>
      </div>
    </div>
  );
}
