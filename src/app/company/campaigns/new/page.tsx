import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { CampaignForm } from "@/components/dashboard/campaign-form";
import { PageSkeleton } from "@/components/ui/misc";
import { DEFAULT_FEE_SCHEDULE } from "@/lib/domain/money";
import { getCurrentCompany } from "@/server/queries";

export const metadata = { title: "Create campaign" };

export default function NewCampaign() {
  return (
    <div className="max-w-3xl space-y-5">
      <PageHeader title="Create campaign" description="Every campaign is reviewed by our team before it goes live, usually within one business day." />
      <Suspense fallback={<PageSkeleton />}><Form /></Suspense>
    </div>
  );
}

async function Form() {
  const { org } = await getCurrentCompany();
  return <CampaignForm productOverview={org.productOverview} fee={DEFAULT_FEE_SCHEDULE} />;
}
