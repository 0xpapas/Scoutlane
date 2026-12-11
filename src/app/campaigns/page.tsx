import { Suspense } from "react";
import { BountyBrowser } from "@/components/marketplace/bounty-browser";
import { PageSkeleton } from "@/components/ui/misc";
import { brand } from "@/config/brand";
import { listActiveCampaigns } from "@/server/queries";

export const metadata = { title: `Explore ${brand.listingTermPlural}` };

export default function CampaignsPage() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-12 sm:px-6">
      <h1 className="text-[32px] font-semibold tracking-tight">Explore {brand.listingTermPlural}</h1>
      <p className="mt-2 max-w-2xl text-[15px] text-fg-muted">
        Companies looking for warm introductions. You&apos;re rewarded only after a qualified meeting takes place and is verified.
      </p>
      <div className="mt-8">
        <Suspense fallback={<PageSkeleton />}><List /></Suspense>
      </div>
    </main>
  );
}

async function List() {
  return <BountyBrowser campaigns={await listActiveCampaigns()} title={`All ${brand.listingTermPlural}`} note="Example listings" />;
}
