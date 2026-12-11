import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { ActionForm } from "@/components/dashboard/action-form";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CampaignStatusBadge, Meter, Money, PageSkeleton } from "@/components/ui/misc";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import type { CampaignStatus } from "@/lib/domain/campaign";
import { formatDate } from "@/lib/utils";
import { campaignStatusAction } from "@/server/actions";
import { getCompanyCampaigns } from "@/server/queries";

export const metadata = { title: "Campaigns" };

const MOVES: Partial<Record<CampaignStatus, [CampaignStatus, string][]>> = {
  draft: [["pending_review", "Submit for review"]],
  pending_review: [["draft", "Back to draft"]],
  rejected: [["draft", "Edit as draft"]],
  active: [["paused", "Pause"], ["closed", "Close"]],
  paused: [["active", "Resume"], ["closed", "Close"]],
};

export default function Campaigns({ searchParams }: PageProps<"/company/campaigns">) {
  return (
    <div className="space-y-5">
      <PageHeader title="Campaigns" description="Rewards are locked once a campaign is live. Budgets and caps can be increased at any time."
        actions={<ButtonLink href="/company/campaigns/new" variant="primary">Create campaign</ButtonLink>} />
      <Suspense fallback={<PageSkeleton />}><List searchParams={searchParams} /></Suspense>
    </div>
  );
}

async function List({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [campaigns, sp] = await Promise.all([getCompanyCampaigns(), searchParams]);
  return (
    <div className="space-y-3">
      {sp.created && <p role="status" className="rounded-md border border-border-strong bg-surface px-3 py-2 text-[13px] text-fg">Campaign saved.</p>}
      <Card>
        <Table>
          <thead><tr><Th>Campaign</Th><Th>Status</Th><Th className="text-right">Meeting reward</Th><Th>Budget used</Th><Th className="text-right">Introductions</Th><Th>Actions</Th></tr></thead>
          <tbody>
            {campaigns.map((c) => (
              <Tr key={c.id}>
                <Td>
                  {["active", "paused", "closed"].includes(c.status) ? <Link href={`/campaigns/${c.id}`} className="font-medium hover:underline">{c.title}</Link> : <span className="font-medium">{c.title}</span>}
                  <div className="text-[12px] text-fg-muted">Closes {formatDate(c.expiresAt)}</div>
                  {c.reviewNote && c.status === "rejected" && <div className="mt-1 text-[12px] text-danger">Reviewer: {c.reviewNote}</div>}
                </Td>
                <Td><CampaignStatusBadge status={c.status} /></Td>
                <Td className="text-right"><Money cents={c.meetingBountyCents} /></Td>
                <Td className="min-w-40">
                  <Meter value={c.capacity.committedCents} max={c.budgetCents} label="Budget used" />
                  <div className="mt-1 text-[12px] text-fg-muted"><Money cents={c.capacity.committedCents} /> / <Money cents={c.budgetCents} /></div>
                </Td>
                <Td className="text-right font-mono tabular">{c.introductionCount}</Td>
                <Td>
                  <div className="flex gap-1">
                    {(MOVES[c.status] ?? []).map(([to, label]) => (
                      <ActionForm key={to} action={campaignStatusAction} hidden={{ id: c.id, to }} className="space-y-1">
                        <Button size="sm" type="submit" variant={to === "closed" ? "ghost" : "secondary"}>{label}</Button>
                      </ActionForm>
                    ))}
                  </div>
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </div>
  );
}
