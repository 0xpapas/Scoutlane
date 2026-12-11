import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/layout/site-header";
import { BountyCard } from "@/components/marketplace/bounty-card";
import { Card, CardBody } from "@/components/ui/card";
import { Avatar, Money, PageSkeleton, VerifiedMark } from "@/components/ui/misc";
import { Stat, StatGrid } from "@/components/ui/stat";
import { COMPANY_SIZES, INDUSTRIES } from "@/lib/domain/industries";
import { percent } from "@/lib/utils";
import { getOrganizationBySlug } from "@/server/queries";

export const metadata = { title: "Company profile" };

export default function CompanyProfile({ params }: PageProps<"/companies/[slug]">) {
  return <Container><Suspense fallback={<PageSkeleton />}><Body params={params} /></Suspense></Container>;
}

async function Body({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getOrganizationBySlug(slug);
  if (!data) notFound();
  const { org, campaigns, stats } = data;
  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <Avatar name={org.name} className="size-12 text-[14px]" />
        <div>
          <h1 className="flex items-center gap-1.5 text-xl font-semibold tracking-tight">{org.name} <VerifiedMark verified /></h1>
          <p className="text-[13px] text-fg-muted">{INDUSTRIES[org.industry]} · {COMPANY_SIZES[org.companySize]} employees · {org.headquarters} · <span className="font-mono text-[12px]">{org.website.replace("https://", "")}</span></p>
        </div>
      </div>
      <Card><CardBody className="space-y-2 text-[13.5px]"><p>{org.description}</p><p className="text-fg-muted">{org.productOverview}</p></CardBody></Card>
      <StatGrid>
        <Stat label="Active campaigns" value={campaigns.length} />
        <Stat label="Meetings held" value={stats.meetingsHeld} />
        <Stat label="Introductions reviewed" value={percent(stats.reviewRate)} detail="share with a decision" />
        <Stat label="Rewards paid" value={<Money cents={stats.rewardsPaidCents} />} />
      </StatGrid>
      <div>
        <h2 className="mb-3 text-[14px] font-semibold">Open campaigns</h2>
        <div className="space-y-4">{campaigns.map((c) => <BountyCard key={c.id} c={c} href={`/campaigns/${c.id}`} />)}</div>
      </div>
    </div>
  );
}
