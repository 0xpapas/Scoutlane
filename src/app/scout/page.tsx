import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState, Money, PageSkeleton, StatusBadge } from "@/components/ui/misc";
import { Stat, StatGrid } from "@/components/ui/stat";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { relativeDays } from "@/lib/utils";
import { getCurrentScout, getScoutEarnings, getScoutIntroductions, listActiveCampaigns } from "@/server/queries";

export const metadata = { title: "Overview" };

export default function ScoutOverview() {
  return <Suspense fallback={<PageSkeleton />}><Body /></Suspense>;
}

const TODO: Record<string, string> = {
  approved: "Waiting for your prospect to confirm — open their confirmation page (demo)",
  consent_confirmed: "Prospect confirmed: make the introduction",
  introduction_made: "Record the meeting time once it's agreed",
  meeting_canceled: "Reschedule or withdraw",
  rejected: "Rejected — you can dispute if you disagree",
  no_show: "Marked as no-show — you can dispute",
};

async function Body() {
  const [scout, intros, earnings, campaigns] = await Promise.all([getCurrentScout(), getScoutIntroductions(), getScoutEarnings(), listActiveCampaigns()]);
  const todo = intros.filter((i) => TODO[i.status] && !(i.status === "rejected" && i.history.some((h) => h.to === "disputed")));
  const recommended = campaigns
    .filter((c) => c.targetIndustries.some((x) => scout.networkIndustries.includes(x)))
    .sort((a, b) => b.scoutMeetingRewardCents - a.scoutMeetingRewardCents).slice(0, 3);
  return (
    <div className="space-y-6">
      <PageHeader title={`Welcome back, ${scout.name.split(" ")[0]}`} description="Your introductions, what needs your attention, and campaigns that match your network."
        actions={<ButtonLink href="/scout/discover" variant="primary">Find campaigns</ButtonLink>} />
      <StatGrid>
        <Stat label="Paid out" value={<Money cents={earnings.paidCents} />} detail="simulated" />
        <Stat label="Approved, awaiting payout" value={<Money cents={earnings.approvedCents + earnings.pendingCents} />} />
        <Stat label="In progress" value={<Money cents={earnings.pipelineCents} />} detail="if every open meeting qualifies" />
        <Stat label="Reputation" value={scout.reputation} detail={`${scout.stats.meetings} qualified meetings`} />
      </StatGrid>

      <Card>
        <CardHeader title="Needs your attention" />
        {todo.length === 0 ? <div className="p-4"><EmptyState title="Nothing waiting on you" /></div> : (
          <ul className="divide-y">
            {todo.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <div className="min-w-0">
                  <Link href={`/scout/introductions/${i.id}`} className="text-[13px] font-medium hover:underline">{i.prospect.fullName} · {i.prospectCompany}</Link>
                  <div className="text-[12px] text-fg-muted">{TODO[i.status]}</div>
                </div>
                <StatusBadge status={i.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader title="Recent introductions" action={<Link href="/scout/introductions" className="text-[12.5px] text-fg-muted hover:text-fg">All</Link>} />
          <Table>
            <thead><tr><Th>Prospect</Th><Th>Company</Th><Th>Status</Th><Th className="text-right">Updated</Th></tr></thead>
            <tbody>
              {intros.slice(0, 6).map((i) => (
                <Tr key={i.id}>
                  <Td><Link href={`/scout/introductions/${i.id}`} className="font-medium hover:underline">{i.prospect.fullName}</Link><div className="text-[12px] text-fg-muted">{i.prospectTitle}</div></Td>
                  <Td>{i.campaign.org.name}</Td>
                  <Td><StatusBadge status={i.status} /></Td>
                  <Td className="text-right text-[12px] text-fg-muted">{relativeDays(i.updatedAt)}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>
        <Card>
          <CardHeader title="Matches your network" description="Campaigns in industries you know." />
          <ul className="divide-y">
            {recommended.map((c) => (
              <li key={c.id} className="px-4 py-3">
                <Link href={`/campaigns/${c.id}`} className="text-[13px] font-medium hover:underline">{c.title}</Link>
                <div className="mt-0.5 flex justify-between text-[12px] text-fg-muted"><span>{c.org.name}</span><Money cents={c.scoutMeetingRewardCents} className="text-fg" /></div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
