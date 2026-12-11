import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/layout/site-header";
import { BountyList } from "@/components/marketplace/bounty-list";
import { Money } from "@/components/ui/misc";
import { getMarketplaceStats, listPublishedBounties } from "@/server/queries";

export const metadata: Metadata = { title: "Bounty marketplace" };

export default async function MarketplacePage() {
  const [bounties, stats] = await Promise.all([listPublishedBounties(), getMarketplaceStats()]);
  return (
    <Container>
      <PageHeader
        title="Bounty marketplace"
        description="Open hiring bounties from verified companies. Rewards are paid after the hire and the guarantee period."
        actions={
          <dl className="flex gap-5 text-right text-[12px] text-fg-muted">
            <div><dt>Open value</dt><dd><Money cents={stats.openValueCents} compact className="text-[15px] text-fg" /></dd></div>
            <div><dt>Median reward</dt><dd><Money cents={stats.medianRewardCents} className="text-[15px] text-fg" /></dd></div>
          </dl>
        }
      />
      <div className="mt-5"><BountyList bounties={bounties} /></div>
    </Container>
  );
}
