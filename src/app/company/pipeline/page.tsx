import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState, Money, PageSkeleton, StatusBadge } from "@/components/ui/misc";
import { PIPELINE_COLUMNS, DEAL_LABEL, type DealStage } from "@/lib/domain/introduction-status";
import { getCompanyIntroductions } from "@/server/queries";

export const metadata = { title: "Sales pipeline" };

export default function Pipeline() {
  return (
    <div className="space-y-5">
      <PageHeader title="Sales pipeline" description="Where every approved introduction stands, and what has turned into revenue." />
      <Suspense fallback={<PageSkeleton />}><Body /></Suspense>
    </div>
  );
}

async function Body() {
  const all = await getCompanyIntroductions();
  const deals: DealStage[] = ["opportunity_created", "closed_won", "closed_lost"];
  return (
    <div className="space-y-6">
      <div>
        <h2 className="mb-2 text-[13px] font-semibold">Introduction pipeline</h2>
        <div className="grid gap-3 overflow-x-auto md:grid-cols-5">
          {PIPELINE_COLUMNS.map((col) => {
            const items = all.filter((i) => col.statuses.includes(i.status));
            return (
              <section key={col.label} className="min-w-52 rounded-lg border bg-surface-2/50 p-2">
                <h3 className="flex justify-between px-1 pb-2 text-[12px] font-medium text-fg-muted"><span>{col.label}</span><span className="font-mono">{items.length}</span></h3>
                <ul className="space-y-2">
                  {items.map((i) => (
                    <li key={i.id} className="rounded-md border bg-surface p-2.5">
                      <Link href={`/company/introductions/${i.id}`} className="block text-[12.5px] font-medium leading-snug hover:underline">{i.prospect?.fullName ?? i.prospectTitle}</Link>
                      <div className="text-[11.5px] text-fg-muted">{i.prospectCompany}</div>
                      <div className="mt-1.5"><StatusBadge status={i.status} /></div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {deals.map((d) => {
          const items = all.filter((i) => i.dealStage === d);
          return (
            <Card key={d}>
              <CardHeader title={`${DEAL_LABEL[d]} (${items.length})`} />
              {items.length ? (
                <ul className="divide-y">
                  {items.map((i) => (
                    <li key={i.id} className="flex justify-between gap-2 px-4 py-2.5 text-[13px]">
                      <Link href={`/company/introductions/${i.id}`} className="hover:underline">{i.prospectCompany}</Link>
                      {d === "closed_won" && i.campaign.dealBonusCents && <span className="text-[12px] text-fg-muted">bonus <Money cents={i.campaign.dealBonusCents} /></span>}
                    </li>
                  ))}
                </ul>
              ) : <div className="p-4"><EmptyState title="None yet" /></div>}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
