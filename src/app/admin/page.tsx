import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Money, PageSkeleton } from "@/components/ui/misc";
import { Stat, StatGrid } from "@/components/ui/stat";
import { getAdminData } from "@/server/queries";

export const metadata = { title: "Operations overview" };

export default function AdminOverview() {
  return (
    <div className="space-y-5">
      <PageHeader title="Operations overview" description="Marketplace health and the queues that need a person." />
      <Suspense fallback={<PageSkeleton />}><Body /></Suspense>
    </div>
  );
}

async function Body() {
  const d = await getAdminData();
  const m = d.metrics;
  const queues = [
    { label: "Accounts awaiting verification", n: d.organizations.filter((o) => o.verification === "pending").length + d.scouts.filter((s) => s.verification === "pending").length, href: "/admin/verification" },
    { label: "Campaigns awaiting review", n: d.campaigns.filter((c) => c.status === "pending_review").length, href: "/admin/campaigns" },
    { label: "Meetings to verify", n: d.introductions.filter((i) => i.status === "meeting_completed").length, href: "/admin/payments" },
    { label: "Rewards to approve or pay", n: d.introductions.filter((i) => ["qualification_verified", "reward_approved"].includes(i.status)).length, href: "/admin/payments" },
    { label: "Open disputes", n: d.disputes.filter((x) => ["open", "under_review"].includes(x.status)).length, href: "/admin/disputes" },
    { label: "Open risk flags", n: d.riskFlags.filter((x) => x.status === "open").length, href: "/admin/disputes" },
  ];
  return (
    <div className="space-y-5">
      <StatGrid>
        <Stat label="Active campaigns" value={m.activeCampaigns} />
        <Stat label="Introductions" value={m.introductions} detail={`${m.meetings} meetings held · ${m.closedWon} closed won`} />
        <Stat label="Gross volume (simulated)" value={<Money cents={m.gmvCents} />} />
        <Stat label="Platform revenue" value={<Money cents={m.recognizedRevenueCents} />} detail={<><Money cents={m.pipelineRevenueCents} /> not yet settled</>} />
      </StatGrid>
      <Card>
        <CardHeader title="Work queues" />
        <ul className="divide-y">
          {queues.map((q) => (
            <li key={q.label}>
              <Link href={q.href} className="flex items-center justify-between px-4 py-2.5 text-[13px] hover:bg-surface-2">
                <span>{q.label}</span><span className={`font-mono tabular ${q.n ? "font-medium" : "text-fg-subtle"}`}>{q.n}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
