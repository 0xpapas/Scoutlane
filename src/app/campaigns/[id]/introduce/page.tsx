import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container, PageHeader } from "@/components/layout/site-header";
import { IntroductionForm } from "@/components/marketplace/introduction-form";
import { PageSkeleton } from "@/components/ui/misc";
import { getCampaign, getCurrentScout } from "@/server/queries";

export const metadata = { title: "Propose an introduction" };

export default function IntroducePage({ params }: PageProps<"/campaigns/[id]/introduce">) {
  return (
    <Container className="max-w-3xl">
      <Suspense fallback={<PageSkeleton />}>
        <Body params={params} />
      </Suspense>
    </Container>
  );
}

async function Body({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [c, scout] = await Promise.all([getCampaign(id), getCurrentScout()]);
  if (!c) notFound();
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={<Link href={`/campaigns/${c.id}`} className="hover:text-fg">← {c.org.name}</Link>}
        title="Propose an introduction"
        description={`${c.title}. Proposing as ${scout.name} (demo account).`}
      />
      {c.accepting ? (
        <IntroductionForm campaignId={c.id} companyName={c.org.name} rewardCents={c.scoutMeetingRewardCents} />
      ) : (
        <p className="text-[13px] text-fg-muted">This campaign isn&apos;t accepting introductions right now.</p>
      )}
    </div>
  );
}
