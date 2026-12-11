import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Label, PageSkeleton, Tags, VerificationBadge } from "@/components/ui/misc";
import { INDUSTRIES, PERSONAS, REGIONS } from "@/lib/domain/industries";
import { getCurrentScout } from "@/server/queries";

export const metadata = { title: "Professional profile" };

export default function Profile() {
  return <Suspense fallback={<PageSkeleton />}><Body /></Suspense>;
}

async function Body() {
  const s = await getCurrentScout();
  return (
    <div className="space-y-5">
      <PageHeader title="Professional profile" description="Companies see this when reviewing your introductions. Editing arrives with accounts."
        actions={<ButtonLink href={`/scouts/${s.handle}`}>View public profile</ButtonLink>} />
      <Card>
        <CardHeader title={s.name} description={s.headline} action={<VerificationBadge status={s.verification} />} />
        <CardBody className="space-y-3 text-[13px]"><p>{s.bio}</p><p className="text-fg-muted">{s.location}</p></CardBody>
      </Card>
      <Card>
        <CardHeader title="Your network" description="Used to recommend campaigns. Be specific — it's checked during verification." />
        <CardBody className="grid gap-4 sm:grid-cols-2">
          <div><Label>Industries</Label><Tags className="mt-1.5" items={s.networkIndustries.map((x) => INDUSTRIES[x])} /></div>
          <div><Label>Decision-maker levels</Label><Tags className="mt-1.5" items={s.networkPersonas.map((x) => PERSONAS[x])} /></div>
          <div><Label>Markets</Label><Tags className="mt-1.5" items={s.networkRegions.map((x) => REGIONS[x])} /></div>
          <div><Label>Expertise</Label><Tags className="mt-1.5" items={s.expertise} /></div>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Employment history" />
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
