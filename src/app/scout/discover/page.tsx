import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { BountyBrowser } from "@/components/marketplace/bounty-browser";
import { PageSkeleton } from "@/components/ui/misc";
import { getSavedCampaignIds, listActiveCampaigns } from "@/server/queries";

export const metadata = { title: "Discover campaigns" };

export default function Discover() {
  return (
    <div className="space-y-5">
      <PageHeader title="Discover bounties" description="Search by company, industry or decision-maker. Bookmark bounties to come back to them." />
      <Suspense fallback={<PageSkeleton />}><List /></Suspense>
    </div>
  );
}

async function List() {
  const [campaigns, saved] = await Promise.all([listActiveCampaigns(), getSavedCampaignIds()]);
  return <BountyBrowser campaigns={campaigns} savedIds={saved} title="Open bounties" />;
}
