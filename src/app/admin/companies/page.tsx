import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { DecisionButtons } from "@/components/dashboard/admin-buttons";
import { Card } from "@/components/ui/card";
import { PageSkeleton, VerificationBadge } from "@/components/ui/misc";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { COMPANY_SIZES, INDUSTRIES } from "@/lib/domain/industries";
import { verificationAction } from "@/server/actions";
import { getAdminData } from "@/server/queries";

export const metadata = { title: "Companies" };

export default function Companies() {
  return (
    <div className="space-y-5">
      <PageHeader title="Companies" />
      <Suspense fallback={<PageSkeleton />}><Body /></Suspense>
    </div>
  );
}

async function Body() {
  const { organizations } = await getAdminData();
  return (
    <Card>
      <Table>
        <thead><tr><Th>Company</Th><Th>Industry</Th><Th>Status</Th><Th className="text-right">Campaigns</Th><Th className="text-right">Introductions</Th><Th>Actions</Th></tr></thead>
        <tbody>{organizations.map((o) => (
          <Tr key={o.id}>
            <Td>{o.verification === "verified" ? <Link href={`/companies/${o.slug}`} className="font-medium hover:underline">{o.name}</Link> : <span className="font-medium">{o.name}</span>}<div className="text-[12px] text-fg-muted">{COMPANY_SIZES[o.companySize]} · {o.headquarters}</div></Td>
            <Td>{INDUSTRIES[o.industry]}</Td>
            <Td><VerificationBadge status={o.verification} /></Td>
            <Td className="text-right font-mono">{o.campaigns}</Td>
            <Td className="text-right font-mono">{o.introductions}</Td>
            <Td>{o.verification === "verified" ? <DecisionButtons action={verificationAction} hidden={{ entity: "organization", id: o.id }} options={[{ value: "suspended", label: "Suspend" }]} />
              : o.verification === "suspended" ? <DecisionButtons action={verificationAction} hidden={{ entity: "organization", id: o.id }} options={[{ value: "verified", label: "Reinstate" }]} /> : null}</Td>
          </Tr>
        ))}</tbody>
      </Table>
    </Card>
  );
}
