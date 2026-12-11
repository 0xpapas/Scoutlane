import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { CampaignList } from "@/components/marketplace/campaign-list";
import { PageSkeleton } from "@/components/ui/misc";
import { getSavedCampaignIds, listActiveCampaigns } from "@/server/queries";

export const metadata = { title: "Discover campaigns" };

export default function Discover() {
  return (
    <div className="space-y-5">
      <PageHeader title="Discover campaigns" description="Filter by industry, reward, company and the decision-makers each company wants to meet. Save campaigns to come back to." />
      <Suspense fallback={<PageSkeleton />}><List /></Suspense>
    </div>
  );
}

async function List() {
  const [campaigns, saved] = await Promise.all([listActiveCampaigns(), getSavedCampaignIds()]);
  return <CampaignList campaigns={campaigns} savedIds={saved} />;
}
