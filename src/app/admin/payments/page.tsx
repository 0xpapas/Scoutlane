import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { DecisionButtons } from "@/components/dashboard/admin-buttons";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState, Money, PageSkeleton, StatusBadge } from "@/components/ui/misc";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { formatDate, formatDateTime } from "@/lib/utils";
import { settleDealBonusAction, transitionAction } from "@/server/actions";
import { getAdminData } from "@/server/queries";

export const metadata = { title: "Payments" };

export default function Payments() {
  return (
    <div className="space-y-5">
      <PageHeader title="Payments" description="Simulated ledger. Verifying a meeting creates the charge and the Scout's earning; approving and paying move them through settlement. No real money moves." />
      <Suspense fallback={<PageSkeleton />}><Body /></Suspense>
    </div>
  );
}

const NEXT = {
  meeting_completed: [{ value: "qualification_verified", label: "Verify meeting", primary: true }, { value: "disputed", label: "Dispute" }],
  qualification_verified: [{ value: "reward_approved", label: "Approve reward", primary: true }],
  reward_approved: [{ value: "reward_paid", label: "Mark paid", primary: true }],
} as const;

const TONE = { pending: "neutral", approved: "info", paid: "success", void: "danger" } as const;

async function Body() {
  const { introductions, ledger } = await getAdminData();
  const queue = introductions.filter((i) => i.status in NEXT);
  const bonuses = ledger.filter((l) => l.kind === "deal_bonus" && l.account === "scout_payable");
  const scoutLines = ledger.filter((l) => l.account !== "company_payable").sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title={`Meeting rewards (${queue.length})`} description="Check the company's confirmation against the campaign criteria before verifying." />
        {queue.length ? (
          <Table>
            <thead><tr><Th>Introduction</Th><Th>Meeting</Th><Th>Status</Th><Th className="text-right">Company pays</Th><Th className="text-right">Scout gets</Th><Th>Action</Th></tr></thead>
            <tbody>{queue.map((i) => (
              <Tr key={i.id}>
                <Td><div className="font-medium">{i.prospectTitle}, {i.prospectCompany}</div><div className="text-[12px] text-fg-muted">{i.scout.name} → {i.campaign.org.name}</div></Td>
                <Td className="text-[12.5px]">{i.meetingAt ? formatDateTime(i.meetingAt) : "—"}</Td>
                <Td><StatusBadge status={i.status} /></Td>
                <Td className="text-right"><Money cents={i.campaign.meetingBountyCents} /></Td>
                <Td className="text-right"><Money cents={i.campaign.scoutMeetingRewardCents} /></Td>
                <Td><DecisionButtons action={transitionAction} field="to" hidden={{ introductionId: i.id, area: "admin", note: "Disputed during payment review" }} options={[...NEXT[i.status as keyof typeof NEXT]]} /></Td>
              </Tr>
            ))}</tbody>
          </Table>
        ) : <div className="p-4"><EmptyState title="Nothing to settle" /></div>}
      </Card>
      <Card>
        <CardHeader title="Closed-deal bonuses" />
        {bonuses.length ? (
          <Table>
            <thead><tr><Th>Introduction</Th><Th>Status</Th><Th className="text-right">Scout gets</Th><Th>Action</Th></tr></thead>
            <tbody>{bonuses.map((l) => (
              <Tr key={l.id}>
                <Td><div className="font-medium">{l.introduction.prospectCompany}</div><div className="text-[12px] text-fg-muted">{l.introduction.scout.name} → {l.introduction.campaign.org.name}</div></Td>
                <Td><Badge tone={TONE[l.status]}>{l.status}</Badge></Td>
                <Td className="text-right"><Money cents={l.amountCents} /></Td>
                <Td>{l.status === "pending" ? <DecisionButtons action={settleDealBonusAction} field="to" hidden={{ introductionId: l.introductionId }} options={[{ value: "approved", label: "Approve", primary: true }, { value: "void", label: "Void" }]} />
                  : l.status === "approved" ? <DecisionButtons action={settleDealBonusAction} field="to" hidden={{ introductionId: l.introductionId }} options={[{ value: "paid", label: "Mark paid", primary: true }]} /> : null}</Td>
              </Tr>
            ))}</tbody>
          </Table>
        ) : <div className="p-4"><EmptyState title="No deal bonuses" /></div>}
      </Card>
      <Card>
        <CardHeader title="Ledger" description="Each payable event writes three lines that sum to zero: the company's charge, the Scout's earning and the platform fee." />
        <Table>
          <thead><tr><Th>Date</Th><Th>Account</Th><Th>Memo</Th><Th>Status</Th><Th className="text-right">Amount</Th></tr></thead>
          <tbody>{ledger.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.introductionId.localeCompare(b.introductionId)).map((l) => (
            <Tr key={l.id}>
              <Td className="text-[12px] text-fg-muted">{formatDate(l.createdAt)}</Td>
              <Td className="font-mono text-[12px]">{l.account}</Td>
              <Td className="text-[12.5px]">{l.memo}</Td>
              <Td><Badge tone={TONE[l.status]}>{l.status}</Badge></Td>
              <Td className="text-right"><Money cents={l.amountCents} /></Td>
            </Tr>
          ))}</tbody>
        </Table>
        <p className="px-4 py-2 text-[12px] text-fg-subtle">{scoutLines.length} earning and fee lines. <Link href="/admin/audit" className="underline">Audit log</Link></p>
      </Card>
    </div>
  );
}
