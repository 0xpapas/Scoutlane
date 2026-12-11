import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { CompanyIntroTable } from "@/components/dashboard/intro-table";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { CampaignStatusBadge, EmptyState, Meter, Money, PageSkeleton } from "@/components/ui/misc";
import { Stat, StatGrid } from "@/components/ui/stat";
import { formatDateTime } from "@/lib/utils";
import { getCompanyBilling, getCompanyCampaigns, getCompanyIntroductions, getCurrentCompany } from "@/server/queries";

export const metadata = { title: "Company overview" };

export default function CompanyOverview() {
  return <Suspense fallback={<PageSkeleton />}><Body /></Suspense>;
}

async function Body() {
  const [{ org, userName }, intros, campaigns, billing] = await Promise.all([getCurrentCompany(), getCompanyIntroductions(), getCompanyCampaigns(), getCompanyBilling()]);
  const inbox = intros.filter((i) => ["proposed", "under_review"].includes(i.status));
  const upcoming = intros.filter((i) => i.status === "meeting_scheduled" && i.meetingAt);
  const toConfirm = intros.filter((i) => i.status === "meeting_scheduled" && i.meetingAt && new Date(i.meetingAt) < new Date());
  const meetings = intros.filter((i) => i.history.some((h) => h.to === "meeting_completed")).length;
  return (
    <div className="space-y-6">
      <PageHeader title={org.name} description={`Signed in as ${userName} (demo). Review introductions, track meetings and manage spend.`}
        actions={<ButtonLink href="/company/campaigns/new" variant="primary">Create campaign</ButtonLink>} />
      <StatGrid>
        <Stat label="Awaiting your review" value={inbox.length} detail={<Link href="/company/inbox" className="hover:text-fg">Open inbox →</Link>} />
        <Stat label="Upcoming meetings" value={upcoming.length} />
        <Stat label="Meetings held" value={meetings} />
        <Stat label="Spend (paid + owed)" value={<Money cents={billing.paidCents + billing.dueCents + billing.pendingCents} />} detail={<>of <Money cents={billing.budgetCents} /> budgeted</>} />
      </StatGrid>
      {toConfirm.length > 0 && (
        <p className="rounded-md bg-warning-soft px-3 py-2 text-[13px] text-warning">{toConfirm.length} past meeting{toConfirm.length > 1 ? "s need" : " needs"} confirming. <Link href="/company/meetings" className="underline">Go to meetings</Link></p>
      )}
      <Card>
        <CardHeader title="New introductions" description="You see the role, company and relationship. Names and contact details appear after the prospect confirms." action={<Link href="/company/inbox" className="text-[12.5px] text-fg-muted hover:text-fg">Inbox</Link>} />
        {inbox.length ? <CompanyIntroTable intros={inbox} /> : <div className="p-4"><EmptyState title="Inbox zero" /></div>}
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Campaigns" />
          <ul className="divide-y">
            {campaigns.map((c) => (
              <li key={c.id} className="px-4 py-3">
                <div className="flex items-center justify-between gap-2"><span className="truncate text-[13px] font-medium">{c.title}</span><CampaignStatusBadge status={c.status} /></div>
                <div className="mt-1.5 flex items-center gap-3 text-[12px] text-fg-muted">
                  <Meter value={c.capacity.committedCents} max={c.budgetCents} label="Budget used" className="max-w-40" />
                  <span><Money cents={c.capacity.committedCents} /> of <Money cents={c.budgetCents} /> reserved</span>
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Upcoming meetings" />
          {upcoming.length ? (
            <ul className="divide-y">
              {upcoming.map((i) => (
                <li key={i.id} className="px-4 py-3 text-[13px]">
                  <Link href={`/company/introductions/${i.id}`} className="font-medium hover:underline">{i.prospect?.fullName ?? i.prospectTitle}</Link>
                  <div className="text-[12px] text-fg-muted">{i.prospectTitle}, {i.prospectCompany} · {formatDateTime(i.meetingAt!)}</div>
                </li>
              ))}
            </ul>
          ) : <div className="p-4"><EmptyState title="No meetings scheduled" /></div>}
        </Card>
      </div>
    </div>
  );
}
