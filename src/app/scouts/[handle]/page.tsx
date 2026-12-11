import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { Avatar, VerifiedMark } from "@/components/ui/misc";
import { Stat, StatGrid } from "@/components/ui/stat";
import { SECTOR_LABEL } from "@/lib/domain/sectors";
import { formatDate } from "@/lib/utils";
import { getScoutByHandle } from "@/server/queries";

export default function ScoutProfilePage({ params }: PageProps<"/scouts/[handle]">) {
  return <Suspense fallback={<Container>{null}</Container>}><Profile params={params} /></Suspense>;
}

async function Profile({ params }: { params: PageProps<"/scouts/[handle]">["params"] }) {
  const { handle } = await params;
  const s = await getScoutByHandle(handle);
  if (!s) notFound();
  return (
    <Container className="max-w-4xl space-y-5">
      <header className="flex items-start gap-4">
        <Avatar name={s.name} className="size-14 text-base" />
        <div>
          <h1 className="flex items-center gap-1.5 text-lg font-semibold">{s.name}<VerifiedMark verified={s.verification === "verified"} /></h1>
          <p className="text-[13px] text-fg-muted">@{s.handle} · {s.headline}</p>
          <p className="text-[12px] text-fg-subtle">{s.location} · Scout since {formatDate(s.joinedAt)}</p>
        </div>
      </header>
      <StatGrid>
        <Stat label="Reputation" value={s.reputation} />
        <Stat label="Placements" value={s.placements} />
        <Stat label="Submissions" value={s.submissions} />
        <Stat label="Accepted for screening" value={`${Math.round(s.acceptanceRate * 100)}%`} detail="Quality signal" />
      </StatGrid>
      <Card>
        <CardBody className="space-y-3">
          <p className="max-w-prose text-[13.5px] leading-relaxed">{s.bio}</p>
          <div className="flex flex-wrap gap-1.5">
            {s.specializations.map((x) => <Badge key={x} tone="success">{SECTOR_LABEL[x]}</Badge>)}
            {s.skills.map((x) => <Badge key={x}>{x}</Badge>)}
          </div>
        </CardBody>
      </Card>
      <p className="text-[12px] text-fg-subtle">Candidate identities are never shown on public profiles.</p>
    </Container>
  );
}
