import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { DecisionButtons } from "@/components/dashboard/admin-buttons";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState, PageSkeleton } from "@/components/ui/misc";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { relativeDays } from "@/lib/utils";
import { disputeStatusAction, riskFlagAction } from "@/server/actions";
import { getAdminData } from "@/server/queries";

export const metadata = { title: "Disputes & risk" };

export default function Disputes() {
  return (
    <div className="space-y-5">
      <PageHeader title="Disputes & risk" description="Reports from Scouts and companies, and flags raised automatically (duplicates, exclusion matches, relationships the prospect didn't confirm). To change an introduction's outcome, use Introductions." />
      <Suspense fallback={<PageSkeleton />}><Body /></Suspense>
    </div>
  );
}

const SEV = { low: "neutral", medium: "warning", high: "danger" } as const;

async function Body() {
  const { disputes, riskFlags } = await getAdminData();
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title="Disputes and reports" />
        {disputes.length ? (
          <Table>
            <thead><tr><Th>Kind</Th><Th>Details</Th><Th>Raised by</Th><Th>Status</Th><Th>Action</Th></tr></thead>
            <tbody>{disputes.map((d) => (
              <Tr key={d.id}>
                <Td><Badge tone="outline">{d.kind.replace("_", " ")}</Badge></Td>
                <Td className="max-w-96 text-[12.5px]">{d.description}{d.introductionId && <div className="mt-0.5 font-mono text-[11.5px] text-fg-subtle">{d.introductionId}</div>}</Td>
                <Td className="text-[12.5px]">{d.raisedBy}<div className="text-[11.5px] text-fg-subtle">{relativeDays(d.createdAt)}</div></Td>
                <Td>{d.status.replace("_", " ")}</Td>
                <Td>{["open", "under_review"].includes(d.status) && (
                  <DecisionButtons action={disputeStatusAction} hidden={{ id: d.id }} options={[
                    ...(d.status === "open" ? [{ value: "under_review", label: "Start review" }] : []),
                    { value: "resolved", label: "Resolve", primary: true }, { value: "dismissed", label: "Dismiss" },
                  ]} />
                )}</Td>
              </Tr>
            ))}</tbody>
          </Table>
        ) : <div className="p-4"><EmptyState title="No disputes" /></div>}
      </Card>
      <Card>
        <CardHeader title="Risk flags" />
        {riskFlags.length ? (
          <Table>
            <thead><tr><Th>Severity</Th><Th>Reason</Th><Th>Entity</Th><Th>Status</Th><Th>Action</Th></tr></thead>
            <tbody>{riskFlags.map((f) => (
              <Tr key={f.id}>
                <Td><Badge tone={SEV[f.severity]}>{f.severity}</Badge></Td>
                <Td className="max-w-96 text-[12.5px]">{f.reason}</Td>
                <Td className="font-mono text-[12px]">{f.entity} {f.entityId}</Td>
                <Td>{f.status}</Td>
                <Td>{f.status === "open" && <DecisionButtons action={riskFlagAction} hidden={{ id: f.id }} options={[{ value: "reviewed", label: "Reviewed", primary: true }, { value: "dismissed", label: "Dismiss" }]} />}</Td>
              </Tr>
            ))}</tbody>
          </Table>
        ) : <div className="p-4"><EmptyState title="No flags" /></div>}
      </Card>
    </div>
  );
}
