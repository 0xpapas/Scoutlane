import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState, PageSkeleton, StatusBadge } from "@/components/ui/misc";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { formatDateTime } from "@/lib/utils";
import { getCompanyIntroductions, type CompanyIntroduction } from "@/server/queries";
import { brand } from "@/config/brand";

export const metadata = { title: "Meetings" };

export default function Meetings() {
  return (
    <div className="space-y-5">
      <PageHeader title="Meetings" description={`Confirm each meeting once it has happened. ${brand.name} verifies it before any reward is owed.`} />
      <Suspense fallback={<PageSkeleton />}><Body /></Suspense>
    </div>
  );
}

function MeetingTable({ items }: { items: CompanyIntroduction[] }) {
  if (!items.length) return <div className="p-4"><EmptyState title="None" /></div>;
  return (
    <Table>
      <thead><tr><Th>When</Th><Th>Prospect</Th><Th>Scout</Th><Th>Status</Th></tr></thead>
      <tbody>
        {items.map((i) => (
          <Tr key={i.id}>
            <Td className="whitespace-nowrap text-[12.5px]">{i.meetingAt ? formatDateTime(i.meetingAt) : "—"}</Td>
            <Td><Link href={`/company/introductions/${i.id}`} className="font-medium hover:underline">{i.prospect?.fullName ?? i.prospectTitle}</Link><div className="text-[12px] text-fg-muted">{i.prospectTitle}, {i.prospectCompany}</div></Td>
            <Td>{i.scout.name}</Td>
            <Td><StatusBadge status={i.status} /></Td>
          </Tr>
        ))}
      </tbody>
    </Table>
  );
}

async function Body() {
  const all = (await getCompanyIntroductions()).filter((i) => i.meetingAt || i.status === "introduction_made");
  const now = new Date();
  return (
    <div className="space-y-5">
      <Card><CardHeader title="To schedule" description="Introduced, no meeting recorded yet." /><MeetingTable items={all.filter((i) => i.status === "introduction_made")} /></Card>
      <Card><CardHeader title="Scheduled" /><MeetingTable items={all.filter((i) => i.status === "meeting_scheduled").sort((a, b) => a.meetingAt!.localeCompare(b.meetingAt!))} /></Card>
      <Card><CardHeader title="Held and verified" /><MeetingTable items={all.filter((i) => ["meeting_completed", "qualification_verified", "reward_approved", "reward_paid"].includes(i.status))} /></Card>
      <Card><CardHeader title="Canceled or no-show" /><MeetingTable items={all.filter((i) => ["meeting_canceled", "no_show", "disputed"].includes(i.status) && (!i.meetingAt || new Date(i.meetingAt) <= now || i.status !== "meeting_scheduled"))} /></Card>
    </div>
  );
}
