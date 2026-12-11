import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { ActionForm } from "@/components/dashboard/action-form";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Textarea } from "@/components/ui/form";
import { CampaignStatusBadge, EmptyState, Label, Money, PageSkeleton, Tags } from "@/components/ui/misc";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { INDUSTRIES } from "@/lib/domain/industries";
import { formatDate } from "@/lib/utils";
import { reviewCampaignAction } from "@/server/actions";
import { getAdminData } from "@/server/queries";

export const metadata = { title: "Campaign moderation" };

export default function CampaignModeration() {
  return (
    <div className="space-y-5">
      <PageHeader title="Campaign moderation" description="Check each campaign is a real B2B offer with clear, lawful targeting and achievable qualification criteria." />
      <Suspense fallback={<PageSkeleton />}><Body /></Suspense>
    </div>
  );
}

async function Body() {
  const { campaigns } = await getAdminData();
  const queue = campaigns.filter((c) => c.status === "pending_review");
  return (
    <div className="space-y-5">
      {queue.length === 0 && <EmptyState title="No campaigns waiting for review" />}
      {queue.map((c) => (
        <Card key={c.id}>
          <CardHeader title={c.title} description={`${c.org.name} · submitted ${formatDate(c.createdAt)}`} />
          <CardBody className="space-y-3 text-[13px]">
            <p>{c.summary}</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <div><Label>Meeting reward</Label><Money cents={c.meetingBountyCents} /> <span className="text-fg-muted">(Scout <Money cents={c.scoutMeetingRewardCents} />)</span></div>
              <div><Label>Budget</Label><Money cents={c.budgetCents} /> · cap {c.maxIntroductions}</div>
              <div><Label>Closes</Label>{formatDate(c.expiresAt)}</div>
            </div>
            <div><Label>Industries</Label><Tags className="mt-1" items={c.targetIndustries.map((x) => INDUSTRIES[x])} /></div>
            <div><Label>Titles</Label><Tags className="mt-1" items={c.targetTitles} /></div>
            <div><Label>Qualifies when</Label><ul className="mt-1 list-disc pl-4">{c.qualificationCriteria.map((q) => <li key={q}>{q}</li>)}</ul></div>
            <ActionForm action={reviewCampaignAction} hidden={{ id: c.id }} className="border-t pt-3">
              <Textarea name="note" placeholder="Note to the company (required to reject)" className="min-h-14" />
              <div className="flex gap-2">
                <Button type="submit" name="decision" value="approve" variant="primary" size="sm">Approve and publish</Button>
                <Button type="submit" name="decision" value="reject" size="sm">Reject</Button>
              </div>
            </ActionForm>
          </CardBody>
        </Card>
      ))}
      <Card>
        <CardHeader title="All campaigns" />
        <Table>
          <thead><tr><Th>Campaign</Th><Th>Company</Th><Th>Status</Th><Th className="text-right">Reward</Th><Th className="text-right">Used</Th></tr></thead>
          <tbody>{campaigns.map((c) => (
            <Tr key={c.id}>
              <Td className="max-w-80">{["active", "paused", "closed"].includes(c.status) ? <Link href={`/campaigns/${c.id}`} className="hover:underline">{c.title}</Link> : c.title}</Td>
              <Td>{c.org.name}</Td>
              <Td><CampaignStatusBadge status={c.status} /></Td>
              <Td className="text-right"><Money cents={c.meetingBountyCents} /></Td>
              <Td className="text-right font-mono">{c.capacity.committed}/{c.maxIntroductions}</Td>
            </Tr>
          ))}</tbody>
        </Table>
      </Card>
    </div>
  );
}
