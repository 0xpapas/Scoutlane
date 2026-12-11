import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Money, PageSkeleton } from "@/components/ui/misc";
import { Stat, StatGrid } from "@/components/ui/stat";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { percent } from "@/lib/utils";
import { getCompanyBilling, getCompanyIntroductions } from "@/server/queries";

export const metadata = { title: "Analytics" };

export default function Analytics() {
  return (
    <div className="space-y-5">
      <PageHeader title="Analytics" description="How introductions convert, and what each meeting and deal costs." />
      <Suspense fallback={<PageSkeleton />}><Body /></Suspense>
    </div>
  );
}

async function Body() {
  const [intros, billing] = await Promise.all([getCompanyIntroductions(), getCompanyBilling()]);
  const reached = (s: string) => intros.filter((i) => i.status === s || i.history.some((h) => h.to === s)).length;
  const funnel = [
    { label: "Proposed", n: intros.length },
    { label: "Approved", n: reached("approved") },
    { label: "Prospect confirmed", n: reached("consent_confirmed") },
    { label: "Meeting held", n: reached("meeting_completed") },
    { label: "Opportunity", n: intros.filter((i) => i.dealStage !== "none").length },
    { label: "Closed won", n: intros.filter((i) => i.dealStage === "closed_won").length },
  ];
  const spent = billing.paidCents + billing.dueCents + billing.pendingCents;
  const meetings = funnel[3].n;
  const won = funnel[5].n;
  const scouts = new Map<string, { name: string; total: number; meetings: number }>();
  for (const i of intros) {
    const r = scouts.get(i.scout.id) ?? { name: i.scout.name, total: 0, meetings: 0 };
    r.total++;
    if (i.history.some((h) => h.to === "meeting_completed")) r.meetings++;
    scouts.set(i.scout.id, r);
  }
  return (
    <div className="space-y-5">
      <StatGrid>
        <Stat label="Approval rate" value={percent(funnel[1].n / (intros.length || 1))} />
        <Stat label="Introduction → meeting" value={percent(meetings / (intros.length || 1))} />
        <Stat label="Cost per meeting" value={meetings ? <Money cents={Math.round(spent / meetings)} /> : "—"} />
        <Stat label="Cost per closed deal" value={won ? <Money cents={Math.round(spent / won)} /> : "—"} />
      </StatGrid>
      <Card>
        <CardHeader title="Conversion funnel" />
        <CardBody className="space-y-2">
          {funnel.map((f) => (
            <div key={f.label} className="grid grid-cols-[9rem_1fr_3rem] items-center gap-3 text-[13px]">
              <span className="text-fg-muted">{f.label}</span>
              <div className="h-2 rounded-full bg-surface-2"><div className="h-2 rounded-full bg-fg" style={{ width: `${(f.n / (funnel[0].n || 1)) * 100}%` }} /></div>
              <span className="text-right font-mono tabular">{f.n}</span>
            </div>
          ))}
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="By Scout" />
        <Table>
          <thead><tr><Th>Scout</Th><Th className="text-right">Introductions</Th><Th className="text-right">Meetings held</Th><Th className="text-right">Conversion</Th></tr></thead>
          <tbody>
            {[...scouts.values()].sort((a, b) => b.meetings - a.meetings).map((r) => (
              <Tr key={r.name}><Td>{r.name}</Td><Td className="text-right font-mono">{r.total}</Td><Td className="text-right font-mono">{r.meetings}</Td><Td className="text-right font-mono">{percent(r.meetings / r.total)}</Td></Tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </div>
  );
}
