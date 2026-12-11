import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container, PageHeader } from "@/components/layout/site-header";
import { SubmissionForm } from "@/components/marketplace/submission-form";
import { Money } from "@/components/ui/misc";
import { getBounty } from "@/server/queries";

export default function SubmitPage({ params }: PageProps<"/bounties/[id]/submit">) {
  return (
    <Suspense fallback={<Container><div className="h-64 animate-pulse rounded-lg bg-surface-2" /></Container>}>
      <SubmitPortal params={params} />
    </Suspense>
  );
}

async function SubmitPortal({ params }: { params: PageProps<"/bounties/[id]/submit">["params"] }) {
  const { id } = await params;
  const b = await getBounty(id);
  if (!b) notFound();
  return (
    <Container className="max-w-3xl">
      <PageHeader
        eyebrow={<Link href={`/bounties/${b.id}`} className="hover:text-fg">← {b.org.name} · {b.title}</Link>}
        title="Submit a candidate"
        description={<>Reward on placement: <Money cents={b.scoutRewardCents} className="text-fg" />. The candidate gets an email to confirm consent before {b.org.name} sees anything.</>}
      />
      <div className="mt-5"><SubmissionForm bountyId={b.id} orgName={b.org.name} mustHave={b.mustHave} /></div>
    </Container>
  );
}
