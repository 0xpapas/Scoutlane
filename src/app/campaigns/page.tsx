import { Suspense } from "react";
import { Container, PageHeader } from "@/components/layout/site-header";
import { CampaignList } from "@/components/marketplace/campaign-list";
import { PageSkeleton } from "@/components/ui/misc";
import { brand } from "@/config/brand";
import { listActiveCampaigns } from "@/server/queries";

export const metadata = { title: "Campaigns" };

export default function CampaignsPage() {
  return (
    <Container>
      <PageHeader
        title="Campaigns"
        description={`Companies looking for warm introductions. Rewards are paid to ${brand.scoutTermPlural.toLowerCase()} only after a qualified meeting is verified.`}
      />
      <div className="mt-5">
        <Suspense fallback={<PageSkeleton />}>
          <List />
        </Suspense>
      </div>
    </Container>
  );
}

async function List() {
  return <CampaignList campaigns={await listActiveCampaigns()} />;
}
