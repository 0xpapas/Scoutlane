import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Avatar, PageSkeleton } from "@/components/ui/misc";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { relativeDays } from "@/lib/utils";
import { getCompanyTeam } from "@/server/queries";

export const metadata = { title: "Team" };

const ROLE = {
  owner: ["Owner", "Everything, including billing"],
  admin: ["Admin", "Campaigns, team and billing"],
  seller: ["Seller", "Review introductions and record meetings"],
  viewer: ["Viewer", "Read only"],
} as const;

export default function Team() {
  return (
    <div className="space-y-5">
      <PageHeader title="Team" description="Who can review introductions and manage campaigns. Invitations arrive with accounts."
        actions={<Button variant="primary" disabled>Invite teammate</Button>} />
      <Suspense fallback={<PageSkeleton />}><Body /></Suspense>
    </div>
  );
}

async function Body() {
  const members = await getCompanyTeam();
  return (
    <Card>
      <CardHeader title={`${members.length} members`} />
      <Table>
        <thead><tr><Th>Name</Th><Th>Role</Th><Th>Permissions</Th><Th className="text-right">Joined</Th></tr></thead>
        <tbody>
          {members.map((m) => (
            <Tr key={m.id}>
              <Td><div className="flex items-center gap-2"><Avatar name={m.name} /><div><div className="font-medium">{m.name} {m.pending && <Badge tone="outline">Invited</Badge>}</div><div className="text-[12px] text-fg-muted">{m.title} · <span className="font-mono">{m.email}</span></div></div></div></Td>
              <Td>{ROLE[m.role][0]}</Td>
              <Td className="text-[12.5px] text-fg-muted">{ROLE[m.role][1]}</Td>
              <Td className="text-right text-[12px] text-fg-muted">{m.pending ? "—" : relativeDays(m.joinedAt)}</Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    </Card>
  );
}
