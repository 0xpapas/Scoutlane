import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { DecisionButtons } from "@/components/dashboard/admin-buttons";
import { Card } from "@/components/ui/card";
import { PageSkeleton, VerificationBadge } from "@/components/ui/misc";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { percent } from "@/lib/utils";
import { verificationAction } from "@/server/actions";
import { getAdminData } from "@/server/queries";

export const metadata = { title: "Scouts" };

export default function Scouts() {
  return (
    <div className="space-y-5">
      <PageHeader title="Scouts" description="Approval and no-show rates help spot low-quality or fabricated introductions." />
      <Suspense fallback={<PageSkeleton />}><Body /></Suspense>
    </div>
  );
}

async function Body() {
  const { scouts, riskFlags } = await getAdminData();
  return (
    <Card>
      <Table>
        <thead><tr><Th>Scout</Th><Th>Status</Th><Th className="text-right">Reputation</Th><Th className="text-right">Introductions</Th><Th className="text-right">Approved</Th><Th className="text-right">Meetings</Th><Th className="text-right">Open flags</Th><Th>Actions</Th></tr></thead>
        <tbody>{scouts.map((s) => {
          const flags = riskFlags.filter((f) => f.status === "open" && f.entity === "scout" && f.entityId === s.id).length;
          return (
            <Tr key={s.id}>
              <Td><Link href={`/scouts/${s.handle}`} className="font-medium hover:underline">{s.name}</Link><div className="text-[12px] text-fg-muted">{s.headline}</div></Td>
              <Td><VerificationBadge status={s.verification} /></Td>
              <Td className="text-right font-mono">{s.reputation}</Td>
              <Td className="text-right font-mono">{s.stats.introductions}</Td>
              <Td className="text-right font-mono">{percent(s.stats.approvalRate)}</Td>
              <Td className="text-right font-mono">{s.stats.meetings}</Td>
              <Td className="text-right font-mono">{flags || "—"}</Td>
              <Td>{s.verification === "verified" ? <DecisionButtons action={verificationAction} hidden={{ entity: "scout", id: s.id }} options={[{ value: "suspended", label: "Suspend" }]} />
                : s.verification === "suspended" ? <DecisionButtons action={verificationAction} hidden={{ entity: "scout", id: s.id }} options={[{ value: "verified", label: "Reinstate" }]} /> : null}</Td>
            </Tr>
          );
        })}</tbody>
      </Table>
    </Card>
  );
}
