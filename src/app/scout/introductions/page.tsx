import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { Card } from "@/components/ui/card";
import { DealBadge, EmptyState, Money, PageSkeleton, StatusBadge } from "@/components/ui/misc";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { relativeDays } from "@/lib/utils";
import { getScoutIntroductions } from "@/server/queries";

export const metadata = { title: "My introductions" };

export default function MyIntroductions() {
  return (
    <div className="space-y-5">
      <PageHeader title="My introductions" description="Every introduction you've proposed, with its current status." />
      <Suspense fallback={<PageSkeleton />}><List /></Suspense>
    </div>
  );
}

async function List() {
  const intros = await getScoutIntroductions();
  if (!intros.length) return <EmptyState title="No introductions yet">Find a campaign that matches someone you know.</EmptyState>;
  return (
    <Card>
      <Table>
        <thead><tr><Th>Prospect</Th><Th>Campaign</Th><Th>Status</Th><Th className="text-right">Reward</Th><Th className="text-right">Updated</Th></tr></thead>
        <tbody>
          {intros.map((i) => (
            <Tr key={i.id}>
              <Td>
                <Link href={`/scout/introductions/${i.id}`} className="font-medium hover:underline">{i.prospect.fullName}</Link>
                <div className="text-[12px] text-fg-muted">{i.prospectTitle} · {i.prospectCompany}</div>
              </Td>
              <Td><div>{i.campaign.org.name}</div><div className="max-w-64 truncate text-[12px] text-fg-muted">{i.campaign.title}</div></Td>
              <Td><div className="flex flex-wrap gap-1"><StatusBadge status={i.status} /><DealBadge stage={i.dealStage} /></div></Td>
              <Td className="text-right"><Money cents={i.campaign.scoutMeetingRewardCents} /></Td>
              <Td className="text-right text-[12px] text-fg-muted">{relativeDays(i.updatedAt)}</Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    </Card>
  );
}
