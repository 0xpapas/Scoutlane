import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState, Money, PageSkeleton } from "@/components/ui/misc";
import { Stat, StatGrid } from "@/components/ui/stat";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { formatDate } from "@/lib/utils";
import { getScoutEarnings } from "@/server/queries";

export const metadata = { title: "Earnings" };

export default function Earnings() {
  return (
    <div className="space-y-5">
      <PageHeader title="Earnings" description="Payouts are simulated during development. Live payouts arrive with Stripe Connect after founder approval." />
      <Suspense fallback={<PageSkeleton />}><Body /></Suspense>
    </div>
  );
}

const TONE = { pending: "neutral", approved: "info", paid: "success", void: "danger" } as const;

async function Body() {
  const e = await getScoutEarnings();
  return (
    <div className="space-y-5">
      <StatGrid>
        <Stat label="Paid" value={<Money cents={e.paidCents} />} />
        <Stat label="Approved for payout" value={<Money cents={e.approvedCents} />} />
        <Stat label="Verified, awaiting approval" value={<Money cents={e.pendingCents} />} />
        <Stat label="Possible from open introductions" value={<Money cents={e.pipelineCents} />} />
      </StatGrid>
      {e.lines.length === 0 ? <EmptyState title="No earnings yet">Rewards appear here once a meeting is verified.</EmptyState> : (
        <Card>
          <Table>
            <thead><tr><Th>Date</Th><Th>Introduction</Th><Th>Type</Th><Th>Status</Th><Th className="text-right">Amount</Th></tr></thead>
            <tbody>
              {e.lines.map((l) => (
                <Tr key={l.id}>
                  <Td className="text-[12px] text-fg-muted">{formatDate(l.createdAt)}</Td>
                  <Td><Link href={`/scout/introductions/${l.introductionId}`} className="hover:underline">{l.introduction.prospectCompany}</Link><div className="text-[12px] text-fg-muted">{l.introduction.campaign.org.name}</div></Td>
                  <Td>{l.kind === "meeting" ? "Qualified meeting" : "Closed-deal bonus"}</Td>
                  <Td><Badge tone={TONE[l.status]}>{l.status}</Badge></Td>
                  <Td className="text-right"><Money cents={l.amountCents} /></Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}
    </div>
  );
}
