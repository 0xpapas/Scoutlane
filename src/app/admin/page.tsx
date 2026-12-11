import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form";
import { Money } from "@/components/ui/misc";
import { Stat, StatGrid } from "@/components/ui/stat";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { DEFAULT_FEE_SCHEDULE } from "@/lib/domain/money";
import { formatDate } from "@/lib/utils";
import { getAdminOverview } from "@/server/queries";

export const metadata: Metadata = { title: "Administration" };

export default async function AdminPage() {
  const a = await getAdminOverview();
  return (
    <Container className="space-y-6">
      <PageHeader title="Administration" description="Verification, review queues, attribution disputes and payment approvals. Every action here writes to the audit log." />
      <StatGrid className="lg:grid-cols-6">
        <Stat label="Live bounties" value={a.metrics.liveBounties} />
        <Stat label="Open bounty value" value={<Money cents={a.metrics.openBountyValueCents} compact />} />
        <Stat label="Submissions" value={a.metrics.submissions} />
        <Stat label="Placements" value={a.metrics.placements} />
        <Stat label="Fee revenue (paid)" value={<Money cents={a.metrics.recognizedRevenueCents} />} />
        <Stat label="Fee revenue (pipeline)" value={<Money cents={a.metrics.pipelineRevenueCents} />} />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Review queue" description="Bounties and accounts awaiting a decision" />
          <ul className="divide-y text-[13px]">
            {a.pendingBounties.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="min-w-0"><Badge tone="warning">Bounty</Badge> <span className="font-medium">{b.title}</span><div className="text-[12px] text-fg-muted">{b.org.name} · <Money cents={b.bountyCents} /></div></div>
                <div className="flex gap-1.5"><Button size="sm" variant="danger">Reject</Button><Button size="sm" variant="primary">Approve</Button></div>
              </li>
            ))}
            {a.pendingOrgs.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div><Badge tone="info">Employer</Badge> <span className="font-medium">{o.name}</span><div className="text-[12px] text-fg-muted">{o.website}</div></div>
                <div className="flex gap-1.5"><Button size="sm" variant="danger">Reject</Button><Button size="sm" variant="primary">Verify</Button></div>
              </li>
            ))}
            {a.pendingScouts.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div><Badge tone="progress">Scout</Badge> <span className="font-medium">{s.name}</span><div className="text-[12px] text-fg-muted">{s.headline}</div></div>
                <div className="flex gap-1.5"><Button size="sm" variant="danger">Reject</Button><Button size="sm" variant="primary">Verify</Button></div>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Payment approvals" description="Guarantee elapsed · simulated payout" />
          <ul className="divide-y text-[13px]">
            {a.payable.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="min-w-0"><span className="font-medium">@{p.scout.handle}</span> → <Money cents={p.bounty.scoutRewardCents} className="text-accent" /><div className="truncate text-[12px] text-fg-muted">{p.bounty.title} · {p.bounty.org.name}</div></div>
                <Button size="sm" variant="primary">Mark paid</Button>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Disputes and duplicates" />
          <ul className="divide-y text-[13px]">
            {a.disputes.map((d) => (
              <li key={d.id} className="px-4 py-2.5">
                <div className="flex items-center gap-2"><Badge tone={d.status === "open" ? "danger" : "warning"}>{d.status.replace("_", " ")}</Badge><span className="font-medium capitalize">{d.kind}</span><span className="font-mono text-[11.5px] text-fg-subtle">{d.id} · {d.submissionId}</span></div>
                <p className="mt-1 text-[12.5px] text-fg-muted">{d.summary}</p>
              </li>
            ))}
            {a.duplicates.map((s) => (
              <li key={s.id} className="px-4 py-2.5 text-[12.5px]"><Badge tone="warning">Auto-flag</Badge> <span className="font-mono">{s.id}</span> matches earlier submission <span className="font-mono">{s.duplicateOf}</span>; first scout keeps attribution.</li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Platform fees" description="Applies to new bounties. Published bounties keep the fee agreed at publication." />
          <CardBody className="grid grid-cols-2 gap-3">
            <Field label="Platform fee (%)" htmlFor="fee"><Input id="fee" type="number" defaultValue={DEFAULT_FEE_SCHEDULE.platformFeeBps / 100} step={0.5} /></Field>
            <Field label="Minimum fee (USD)" htmlFor="minfee"><Input id="minfee" type="number" defaultValue={DEFAULT_FEE_SCHEDULE.minPlatformFeeCents / 100} step={100} /></Field>
            <div className="col-span-2 flex justify-end"><Button size="sm" variant="primary" disabled>Save (Milestone 2)</Button></div>
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader title="Audit log" description="Append-only. Admins can read; no one can edit or delete." />
          <Table>
            <thead><tr><Th>#</Th><Th>When</Th><Th>Actor</Th><Th>Action</Th><Th>Entity</Th></tr></thead>
            <tbody>
              {a.auditLog.map((e) => (
                <Tr key={e.id}>
                  <Td className="font-mono text-fg-subtle">{e.id}</Td><Td className="whitespace-nowrap text-fg-muted">{formatDate(e.at)}</Td>
                  <Td>{e.actor}</Td><Td className="font-mono text-[12px]">{e.action}</Td><Td className="font-mono text-[12px] text-fg-muted">{e.entity}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>
        <Card>
          <CardHeader title="Suspicious activity" />
          <ul className="divide-y text-[13px]">
            {a.riskFlags.map((r) => (
              <li key={r.id} className="px-4 py-2.5"><Badge tone={r.severity === "medium" ? "warning" : "neutral"}>{r.severity}</Badge> <span className="font-medium">{r.entity}</span><p className="text-[12.5px] text-fg-muted">{r.reason}</p></li>
            ))}
          </ul>
        </Card>
      </div>
    </Container>
  );
}
