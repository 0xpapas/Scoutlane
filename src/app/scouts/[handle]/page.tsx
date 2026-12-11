import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/layout/site-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Avatar, Label, PageSkeleton, Tags, VerifiedMark } from "@/components/ui/misc";
import { Stat, StatGrid } from "@/components/ui/stat";
import { INDUSTRIES, PERSONAS, REGIONS } from "@/lib/domain/industries";
import { formatDate, percent } from "@/lib/utils";
import { getScoutByHandle } from "@/server/queries";

export const metadata = { title: "Scout profile" };

export default function ScoutProfile({ params }: PageProps<"/scouts/[handle]">) {
  return <Container className="max-w-4xl"><Suspense fallback={<PageSkeleton />}><Body params={params} /></Suspense></Container>;
}

async function Body({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const s = await getScoutByHandle(handle);
  if (!s) notFound();
  return (
    <div className="space-y-5">
      <div className="flex items-start gap-4">
        <Avatar name={s.name} className="size-12 text-[14px]" />
        <div>
          <h1 className="flex items-center gap-1.5 text-xl font-semibold tracking-tight">{s.name} <VerifiedMark verified /></h1>
          <p className="text-[13px] text-fg-muted">{s.headline} · {s.location}</p>
          <p className="text-[12px] text-fg-subtle">@{s.handle} · member since {formatDate(s.joinedAt)}</p>
        </div>
      </div>
      <StatGrid>
        <Stat label="Reputation" value={s.reputation} />
        <Stat label="Introductions" value={s.stats.introductions} />
        <Stat label="Approval rate" value={percent(s.stats.approvalRate)} />
        <Stat label="Qualified meetings" value={s.stats.meetings} detail={`${s.stats.deals} closed deals`} />
      </StatGrid>
      <Card><CardHeader title="About" /><CardBody><p className="text-[13.5px]">{s.bio}</p></CardBody></Card>
      <Card>
        <CardHeader title="Network" description="Where this Scout's relationships are strongest (self-reported, reviewed at verification)." />
        <CardBody className="grid gap-4 sm:grid-cols-2">
          <div><Label>Industries</Label><Tags className="mt-1.5" items={s.networkIndustries.map((x) => INDUSTRIES[x])} /></div>
          <div><Label>Decision-maker levels</Label><Tags className="mt-1.5" items={s.networkPersonas.map((x) => PERSONAS[x])} /></div>
          <div><Label>Markets</Label><Tags className="mt-1.5" items={s.networkRegions.map((x) => REGIONS[x])} /></div>
          <div><Label>Expertise</Label><Tags className="mt-1.5" items={s.expertise} /></div>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Experience" />
        <ul className="divide-y">
          {s.experience.map((e) => (
            <li key={e.company + e.start} className="flex justify-between gap-4 px-4 py-2.5 text-[13px]">
              <span><span className="font-medium">{e.title}</span> · {e.company}</span>
              <span className="font-mono text-[12px] text-fg-subtle">{e.start}–{e.end ?? "now"}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
