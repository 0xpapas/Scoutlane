import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { DealBadge, StatusBadge } from "@/components/ui/misc";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { RELATIONSHIPS } from "@/lib/domain/industries";
import { relativeDays } from "@/lib/utils";
import type { CompanyIntroduction } from "@/server/queries";

/** Company-side introduction table. Shows identity only where the query layer provided it. */
export function CompanyIntroTable({ intros }: { intros: CompanyIntroduction[] }) {
  return (
    <Table>
      <thead><tr><Th>Prospect</Th><Th>Introduced by</Th><Th>Campaign</Th><Th>Status</Th><Th className="text-right">Updated</Th></tr></thead>
      <tbody>
        {intros.map((i) => (
          <Tr key={i.id}>
            <Td>
              <Link href={`/company/introductions/${i.id}`} className="font-medium hover:underline">{i.prospectTitle}</Link>
              <div className="text-[12px] text-fg-muted">{i.prospect ? `${i.prospect.fullName} · ` : ""}{i.prospectCompany}</div>
              <div className="mt-1 flex flex-wrap gap-1">
                {i.exclusionMatch && <Badge tone="warning">On exclusion list</Badge>}
                {i.duplicateOf && <Badge tone="warning">Possible duplicate</Badge>}
                {i.hasConflict && <Badge tone="outline">Conflict disclosed</Badge>}
              </div>
            </Td>
            <Td><div>{i.scout.name}</div><div className="text-[12px] text-fg-muted">{RELATIONSHIPS[i.relationship]} · {i.relationshipYears} yrs</div></Td>
            <Td className="max-w-56"><div className="truncate">{i.campaign.title}</div></Td>
            <Td><div className="flex flex-wrap gap-1"><StatusBadge status={i.status} /><DealBadge stage={i.dealStage} /></div></Td>
            <Td className="text-right text-[12px] text-fg-muted">{relativeDays(i.updatedAt)}</Td>
          </Tr>
        ))}
      </tbody>
    </Table>
  );
}
