import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { Money, VerifiedMark } from "@/components/ui/misc";
import { Stat, StatGrid } from "@/components/ui/stat";
import { SECTOR_LABEL } from "@/lib/domain/sectors";
import { getOrganization } from "@/server/queries";

export default function CompanyPage({ params }: PageProps<"/companies/[slug]">) {
  return <Suspense fallback={<Container>{null}</Container>}><Company params={params} /></Suspense>;
}

async function Company({ params }: { params: PageProps<"/companies/[slug]">["params"] }) {
  const { slug } = await params;
  const data = await getOrganization(slug);
  if (!data) notFound();
  const { org, bounties } = data;
  return (
    <Container className="max-w-4xl space-y-5">
      <header>
        <h1 className="flex items-center gap-1.5 text-lg font-semibold">{org.name}<VerifiedMark verified={org.verification === "verified"} /></h1>
        <p className="text-[13px] text-fg-muted">{SECTOR_LABEL[org.sector]} · {org.headquarters} · {org.headcountBand} employees</p>
        <p className="mt-2 max-w-prose text-[13.5px]">{org.description}</p>
        {org.verification !== "verified" && <Badge tone="warning" className="mt-2">Verification {org.verification}</Badge>}
      </header>
      <StatGrid>
        <Stat label="Open bounties" value={bounties.length} />
        <Stat label="Placements on Scoutline" value={org.placementsCount} />
        <Stat label="Median days to hire" value={org.medianDaysToHire || "—"} />
        <Stat label="Open bounty value" value={<Money cents={bounties.reduce((n, b) => n + b.bountyCents, 0)} />} />
      </StatGrid>
      <Card>
        <CardHeader title="Open bounties" />
        <ul className="divide-y">
          {bounties.map((b) => (
            <li key={b.id}>
              <Link href={`/bounties/${b.id}`} className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-surface-2/60">
                <span className="text-[13px] font-medium">{b.title}</span>
                <Money cents={b.scoutRewardCents} className="text-[13px] text-accent" />
              </Link>
            </li>
          ))}
          {bounties.length === 0 && <li className="px-4 py-6 text-center text-[13px] text-fg-muted">No open bounties.</li>}
        </ul>
      </Card>
    </Container>
  );
}
