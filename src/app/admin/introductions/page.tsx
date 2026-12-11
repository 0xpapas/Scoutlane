import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { Timeline } from "@/components/dashboard/timeline";
import { TransitionPanel } from "@/components/dashboard/transition-panel";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { DealBadge, PageSkeleton, StatusBadge } from "@/components/ui/misc";
import { RELATIONSHIPS } from "@/lib/domain/industries";
import { relativeDays } from "@/lib/utils";
import { getAdminData } from "@/server/queries";

export const metadata = { title: "Introductions" };

export default function AdminIntroductions() {
  return (
    <div className="space-y-5">
      <PageHeader title="Introductions" description="Every introduction on the platform. Open a row to see its history or step in." />
      <Suspense fallback={<PageSkeleton />}><Body /></Suspense>
    </div>
  );
}

async function Body() {
  const { introductions, riskFlags } = await getAdminData();
  const sorted = [...introductions].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <Card>
      <ul className="divide-y">
        {sorted.map((i) => {
          const flags = riskFlags.filter((f) => f.entity === "introduction" && f.entityId === i.id && f.status === "open");
          return (
            <li key={i.id}>
              <details className="group">
                <summary className="grid cursor-pointer list-none grid-cols-1 gap-1 px-4 py-2.5 hover:bg-surface-2 sm:grid-cols-[1fr_12rem_10rem_5rem] sm:items-center">
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-medium">{i.prospectTitle} · {i.prospectCompany}</div>
                    <div className="truncate text-[12px] text-fg-muted">{i.scout.name} → {i.campaign.org.name} · <span className="font-mono">{i.id}</span></div>
                  </div>
                  <div className="flex flex-wrap gap-1"><StatusBadge status={i.status} /><DealBadge stage={i.dealStage} /></div>
                  <div className="flex flex-wrap gap-1">
                    {i.duplicateOf && <Badge tone="warning">Duplicate?</Badge>}
                    {i.exclusionMatch && <Badge tone="warning">Excluded</Badge>}
                    {flags.length > 0 && <Badge tone="danger">{flags.length} flag{flags.length > 1 ? "s" : ""}</Badge>}
                  </div>
                  <div className="text-[12px] text-fg-subtle sm:text-right">{relativeDays(i.updatedAt)}</div>
                </summary>
                <div className="grid gap-5 border-t bg-surface-2/40 px-4 py-4 lg:grid-cols-2">
                  <div className="space-y-3 text-[13px]">
                    <p><span className="text-fg-muted">Relationship: </span>{RELATIONSHIPS[i.relationship]}, {i.relationshipYears} yrs. {i.relationshipContext}</p>
                    <p><span className="text-fg-muted">Consent: </span>{i.consent}</p>
                    {i.hasConflict && <p><span className="text-fg-muted">Conflict: </span>{i.conflictDetails}</p>}
                    {flags.map((f) => <p key={f.id} className="text-danger">{f.reason}</p>)}
                    <TransitionPanel introductionId={i.id} area="admin" status={i.status} />
                  </div>
                  <Timeline events={i.history} />
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
