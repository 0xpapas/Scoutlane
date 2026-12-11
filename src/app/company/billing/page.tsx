import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState, Meter, Money, PageSkeleton } from "@/components/ui/misc";
import { Stat, StatGrid } from "@/components/ui/stat";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { formatDate } from "@/lib/utils";
import { getCompanyBilling } from "@/server/queries";

export const metadata = { title: "Spending & billing" };

export default function Billing() {
  return (
    <div className="space-y-5">
      <PageHeader title="Spending & billing" description="Charges appear only when a meeting is verified. During development every charge is simulated and settled manually — no card is charged." />
      <Suspense fallback={<PageSkeleton />}><Body /></Suspense>
    </div>
  );
}

const TONE = { pending: "neutral", approved: "info", paid: "success", void: "danger" } as const;
const LABEL = { pending: "Verified", approved: "Invoiced", paid: "Paid", void: "Void" } as const;

async function Body() {
  const b = await getCompanyBilling();
  return (
    <div className="space-y-5">
      <StatGrid>
        <Stat label="Paid" value={<Money cents={b.paidCents} />} />
        <Stat label="Due" value={<Money cents={b.dueCents} />} detail="approved, awaiting settlement" />
        <Stat label="Verified, being approved" value={<Money cents={b.pendingCents} />} />
        <Stat label="Reserved by approvals" value={<Money cents={b.committedCents} />} detail={<>of <Money cents={b.budgetCents} /> budgeted</>} />
      </StatGrid>
      <Card>
        <CardHeader title="Budget by campaign" />
        <Table>
          <thead><tr><Th>Campaign</Th><Th>Reserved</Th><Th className="text-right">Budget</Th><Th className="text-right">Remaining</Th></tr></thead>
          <tbody>
            {b.campaigns.map((c) => (
              <Tr key={c.id}>
                <Td className="max-w-72"><div className="truncate">{c.title}</div></Td>
                <Td className="min-w-40"><Meter value={c.capacity.committedCents} max={c.budgetCents} label="Budget used" /><div className="mt-1 text-[12px] text-fg-muted"><Money cents={c.capacity.committedCents} /></div></Td>
                <Td className="text-right"><Money cents={c.budgetCents} /></Td>
                <Td className="text-right"><Money cents={c.capacity.remainingBudgetCents} /></Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Card>
      <Card>
        <CardHeader title="Charges" />
        {b.lines.length === 0 ? <div className="p-4"><EmptyState title="No charges yet" /></div> : (
          <Table>
            <thead><tr><Th>Date</Th><Th>Introduction</Th><Th>Type</Th><Th>Status</Th><Th className="text-right">Amount</Th></tr></thead>
            <tbody>
              {b.lines.map((l) => (
                <Tr key={l.id}>
                  <Td className="text-[12px] text-fg-muted">{formatDate(l.createdAt)}</Td>
                  <Td><Link href={`/company/introductions/${l.introductionId}`} className="hover:underline">{l.introduction.prospect?.fullName ?? l.introduction.prospectTitle}</Link><div className="text-[12px] text-fg-muted">{l.introduction.prospectCompany}</div></Td>
                  <Td>{l.kind === "meeting" ? "Verified meeting" : "Closed-deal bonus"}</Td>
                  <Td><Badge tone={TONE[l.status]}>{LABEL[l.status]}</Badge></Td>
                  <Td className="text-right"><Money cents={-l.amountCents} /></Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
