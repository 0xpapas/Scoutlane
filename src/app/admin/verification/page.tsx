import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { DecisionButtons } from "@/components/dashboard/admin-buttons";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState, PageSkeleton } from "@/components/ui/misc";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { INDUSTRIES } from "@/lib/domain/industries";
import { relativeDays } from "@/lib/utils";
import { verificationAction } from "@/server/actions";
import { getAdminData } from "@/server/queries";

export const metadata = { title: "User verification" };

const DECIDE = [{ value: "verified", label: "Verify", primary: true }, { value: "rejected", label: "Reject" }];

export default function Verification() {
  return (
    <div className="space-y-5">
      <PageHeader title="User verification" description="Check company domains and Scout employment history before they can publish campaigns or propose introductions." />
      <Suspense fallback={<PageSkeleton />}><Body /></Suspense>
    </div>
  );
}

async function Body() {
  const d = await getAdminData();
  const orgs = d.organizations.filter((o) => o.verification === "pending");
  const scouts = d.scouts.filter((s) => s.verification === "pending");
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title={`Companies (${orgs.length})`} />
        {orgs.length ? (
          <Table>
            <thead><tr><Th>Company</Th><Th>Domain</Th><Th>Applied</Th><Th>Decision</Th></tr></thead>
            <tbody>{orgs.map((o) => (
              <Tr key={o.id}>
                <Td><div className="font-medium">{o.name}</div><div className="text-[12px] text-fg-muted">{INDUSTRIES[o.industry]} · {o.headquarters}</div></Td>
                <Td className="font-mono text-[12.5px]">{o.website.replace("https://", "")}</Td>
                <Td className="text-[12px] text-fg-muted">{relativeDays(o.createdAt)}</Td>
                <Td><DecisionButtons action={verificationAction} hidden={{ entity: "organization", id: o.id }} options={DECIDE} /></Td>
              </Tr>
            ))}</tbody>
          </Table>
        ) : <div className="p-4"><EmptyState title="No companies waiting" /></div>}
      </Card>
      <Card>
        <CardHeader title={`Scouts (${scouts.length})`} />
        {scouts.length ? (
          <Table>
            <thead><tr><Th>Scout</Th><Th>Most recent role</Th><Th>Applied</Th><Th>Decision</Th></tr></thead>
            <tbody>{scouts.map((s) => (
              <Tr key={s.id}>
                <Td><Link href={`/scouts/${s.handle}`} className="font-medium hover:underline">{s.name}</Link><div className="text-[12px] text-fg-muted">{s.headline}</div></Td>
                <Td className="text-[12.5px]">{s.experience[0] ? `${s.experience[0].title}, ${s.experience[0].company}` : "—"}</Td>
                <Td className="text-[12px] text-fg-muted">{relativeDays(s.joinedAt)}</Td>
                <Td><DecisionButtons action={verificationAction} hidden={{ entity: "scout", id: s.id }} options={DECIDE} /></Td>
              </Tr>
            ))}</tbody>
          </Table>
        ) : <div className="p-4"><EmptyState title="No Scouts waiting" /></div>}
      </Card>
    </div>
  );
}
