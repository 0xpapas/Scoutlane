import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageHeader } from "@/components/layout/site-header";
import { StatusTimeline } from "@/components/dashboard/timeline";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Money, StatusBadge } from "@/components/ui/misc";
import { Stat, StatGrid } from "@/components/ui/stat";
import { TERMINAL } from "@/lib/domain/submission-status";
import { formatDate } from "@/lib/utils";
import { getScoutWorkspace } from "@/server/queries";

export const metadata: Metadata = { title: "Scout dashboard" };

export default async function ScoutDashboard() {
  const { scout, submissions, ledger } = await getScoutWorkspace();
  const active = submissions.filter((s) => !TERMINAL.has(s.status));
  const pending = ledger.filter((l) => l.status === "pending" || l.status === "approved").reduce((n, l) => n + l.amountCents, 0);
  const paid = ledger.filter((l) => l.status === "paid").reduce((n, l) => n + l.amountCents, 0);
  const potential = active.filter((s) => !["guarantee_period", "bounty_payable"].includes(s.status)).reduce((n, s) => n + s.bounty.scoutRewardCents, 0);

  return (
    <Container className="space-y-6">
      <PageHeader
        eyebrow={<>Signed in as {scout.name} (demo) · <Link href={`/scouts/${scout.handle}`} className="hover:text-fg">@{scout.handle}</Link></>}
        title="Your submissions"
        actions={<><ButtonLink href="/scout/earnings" size="sm">Earnings</ButtonLink><ButtonLink href="/bounties" variant="primary" size="sm">Browse bounties</ButtonLink></>}
      />
      <StatGrid>
        <Stat label="Active submissions" value={active.length} detail={`${submissions.length} all time`} />
        <Stat label="In-pipeline potential" value={<Money cents={potential} />} detail="If every active candidate is hired" />
        <Stat label="Pending rewards" value={<Money cents={pending} />} detail="Hired · in guarantee or approved" />
        <Stat label="Reputation" value={scout.reputation} detail={`${scout.placements} placements · ${Math.round(scout.acceptanceRate * 100)}% accepted`} />
      </StatGrid>

      <Card>
        <CardHeader title="Tracking" description="Status history is recorded with timestamps for every change." />
        <ul className="divide-y">
          {submissions.map((s) => (
            <li key={s.id}>
              <details className="group">
                <summary className="grid cursor-pointer list-none gap-2 px-4 py-3 hover:bg-surface-2/60 sm:grid-cols-[1.3fr_1.5fr_auto_auto] sm:items-center sm:gap-4">
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-medium">{s.candidate.name}</div>
                    <div className="truncate text-[12px] text-fg-muted">{s.candidate.title}</div>
                  </div>
                  <div className="min-w-0 text-[12.5px]">
                    <div className="truncate">{s.bounty.title}</div>
                    <div className="truncate text-fg-muted">{s.bounty.org.name}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <StatusBadge status={s.status} />
                    {s.consent === "requested" && <Badge tone="warning">Awaiting consent</Badge>}
                  </div>
                  <Money cents={s.bounty.scoutRewardCents} className="text-[13px] text-fg-muted sm:text-right" />
                </summary>
                <div className="grid gap-4 border-t bg-surface-2/40 px-4 py-3 sm:grid-cols-[1fr_240px]">
                  <StatusTimeline events={s.history} />
                  <dl className="space-y-1 text-[12px]">
                    <div className="flex justify-between"><dt className="text-fg-muted">Submitted</dt><dd>{formatDate(s.submittedAt)}</dd></div>
                    <div className="flex justify-between"><dt className="text-fg-muted">Ownership until</dt><dd>{formatDate(s.ownershipExpiresAt)}</dd></div>
                    <div className="flex justify-between"><dt className="text-fg-muted">Consent</dt><dd>{s.consent}</dd></div>
                    <div className="flex justify-between"><dt className="text-fg-muted">Reference</dt><dd className="font-mono">{s.id}</dd></div>
                  </dl>
                </div>
              </details>
            </li>
          ))}
        </ul>
      </Card>
      <p className="text-[12px] text-fg-subtle">Total paid to date: <Money cents={paid} /></p>
    </Container>
  );
}
