import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { Card } from "@/components/ui/card";
import { PageSkeleton } from "@/components/ui/misc";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { formatDateTime } from "@/lib/utils";
import { getAdminData } from "@/server/queries";

export const metadata = { title: "Audit log" };

export default function Audit() {
  return (
    <div className="space-y-5">
      <PageHeader title="Audit log" description="Every privileged action: status changes, verification, campaign review, payments and exclusions. Read-only." />
      <Suspense fallback={<PageSkeleton />}><Body /></Suspense>
    </div>
  );
}

async function Body() {
  const { auditLog } = await getAdminData();
  const rows = [...auditLog].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 300);
  return (
    <Card>
      <Table>
        <thead><tr><Th>When</Th><Th>Actor</Th><Th>Action</Th><Th>Entity</Th><Th>Detail</Th></tr></thead>
        <tbody>{rows.map((a) => (
          <Tr key={a.id}>
            <Td className="whitespace-nowrap text-[12px] text-fg-muted">{formatDateTime(a.at)}</Td>
            <Td className="text-[12.5px]">{a.actor}</Td>
            <Td className="font-mono text-[12px]">{a.action}</Td>
            <Td className="font-mono text-[12px]">{a.entity}</Td>
            <Td className="max-w-96 truncate text-[12.5px] text-fg-muted">{a.detail}</Td>
          </Tr>
        ))}</tbody>
      </Table>
    </Card>
  );
}
