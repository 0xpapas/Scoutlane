import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { BountyCard } from "@/components/marketplace/bounty-card";
import { EmptyState, PageSkeleton } from "@/components/ui/misc";
import { getSavedCampaigns } from "@/server/queries";

export const metadata = { title: "Saved campaigns" };

export default function Saved() {
  return (
    <div className="space-y-5">
      <PageHeader title="Saved campaigns" />
      <Suspense fallback={<PageSkeleton />}><List /></Suspense>
    </div>
  );
}

async function List() {
  const campaigns = await getSavedCampaigns();
  if (!campaigns.length) return <EmptyState title="No saved campaigns">Use the bookmark on any campaign in Discover.</EmptyState>;
  return <div className="space-y-4">{campaigns.map((c) => <BountyCard key={c.id} c={c} href={`/campaigns/${c.id}`} saved />)}</div>;
}
