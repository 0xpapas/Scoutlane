import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { CompanyIntroTable } from "@/components/dashboard/intro-table";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState, PageSkeleton } from "@/components/ui/misc";
import { getCompanyIntroductions } from "@/server/queries";

export const metadata = { title: "Introduction inbox" };

export default function Inbox() {
  return (
    <div className="space-y-5">
      <PageHeader title="Introduction inbox" description="Approve the introductions that fit. Approving reserves one meeting reward and asks the prospect to confirm; you'll see their details once they do." />
      <Suspense fallback={<PageSkeleton />}><Body /></Suspense>
    </div>
  );
}

async function Body() {
  const all = await getCompanyIntroductions();
  const groups = [
    { title: "Needs review", items: all.filter((i) => ["proposed", "under_review"].includes(i.status)) },
    { title: "Waiting on the prospect", items: all.filter((i) => i.status === "approved") },
    { title: "Introduced", items: all.filter((i) => ["consent_confirmed", "introduction_made"].includes(i.status)) },
    { title: "Closed", items: all.filter((i) => ["rejected", "duplicate", "withdrawn", "disputed", "no_show"].includes(i.status)) },
  ];
  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <Card key={g.title}>
          <CardHeader title={`${g.title} (${g.items.length})`} />
          {g.items.length ? <CompanyIntroTable intros={g.items} /> : <div className="p-4"><EmptyState title="Nothing here" /></div>}
        </Card>
      ))}
    </div>
  );
}
