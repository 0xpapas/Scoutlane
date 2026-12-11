import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { Money } from "@/components/ui/misc";
import { Stat, StatGrid } from "@/components/ui/stat";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { formatDate } from "@/lib/utils";
import { getScoutWorkspace } from "@/server/queries";

export const metadata: Metadata = { title: "Earnings" };

const TONE = { pending: "warning", approved: "info", paid: "success", void: "danger" } as const;
const LABEL = { pending: "In guarantee", approved: "Approved for payout", paid: "Paid", void: "Void" } as const;

export default async function EarningsPage() {
  const { ledger, submissions } = await getScoutWorkspace();
  const sum = (st: string[]) => ledger.filter((l) => st.includes(l.status)).reduce((n, l) => n + l.amountCents, 0);
  return (
    <Container className="space-y-6">
      <PageHeader
        title="Earnings and rewards"
        description="Simulated ledger. Rewards become payable after the guarantee period and are released by the Scoutline team. No real money moves yet."
      />
      <StatGrid>
        <Stat label="Paid out" value={<Money cents={sum(["paid"])} />} />
        <Stat label="Approved, awaiting payout" value={<Money cents={sum(["approved"])} />} />
        <Stat label="In guarantee period" value={<Money cents={sum(["pending"])} />} />
        <Stat label="Placements" value={ledger.length} detail={`${submissions.length} submissions`} />
      </StatGrid>
      <Card>
        <CardHeader title="Ledger" />
        <Table>
          <thead><tr><Th>Date</Th><Th>Placement</Th><Th>Status</Th><Th className="text-right">Amount</Th></tr></thead>
          <tbody>
            {ledger.map((l) => (
              <Tr key={l.id}>
                <Td className="whitespace-nowrap text-fg-muted">{formatDate(l.createdAt)}</Td>
                <Td><div className="font-medium">{l.submission.candidate.name}</div><div className="text-[12px] text-fg-muted">{l.submission.bounty.title} · {l.submission.bounty.org.name}</div></Td>
                <Td><Badge tone={TONE[l.status]}>{LABEL[l.status]}</Badge></Td>
                <Td className="text-right"><Money cents={l.amountCents} /></Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </Container>
  );
}
