import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { CampaignList } from "@/components/marketplace/campaign-list";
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
  return <CampaignList campaigns={campaigns} savedIds={campaigns.map((c) => c.id)} />;
}
