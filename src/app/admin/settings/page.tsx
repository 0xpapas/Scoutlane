import { PageHeader } from "@/components/layout/site-header";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Label } from "@/components/ui/misc";
import { brand } from "@/config/brand";
import { DEFAULT_FEE_SCHEDULE, formatBps } from "@/lib/domain/money";
import { resetDemoAction } from "@/server/actions";

export const metadata = { title: "Platform settings" };

export default function PlatformSettings() {
  return (
    <div className="space-y-5">
      <PageHeader title="Platform settings" description="Fee and policy values are stored in the database (fee_schedules, platform_settings). Editing them here arrives with accounts." />
      <Card>
        <CardHeader title="Fees" description="Applied when a campaign is published and then locked for that campaign." />
        <CardBody className="grid gap-3 text-[13px] sm:grid-cols-3">
          <div><Label>Default schedule</Label>Launch default</div>
          <div><Label>Platform fee</Label><span className="font-mono">{formatBps(DEFAULT_FEE_SCHEDULE.platformFeeBps)}</span> of each payable event</div>
          <div><Label>Minimum fee</Label><span className="font-mono">${DEFAULT_FEE_SCHEDULE.minPlatformFeeCents / 100}</span></div>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Policy" />
        <CardBody className="grid gap-3 text-[13px] sm:grid-cols-3">
          <div><Label>Payments mode</Label><span className="font-mono">simulated</span></div>
          <div><Label>Introduction ownership</Label>180 days</div>
          <div><Label>Consent text version</Label><span className="font-mono">2026-12-v1</span></div>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Brand" description="Set in src/config/brand.ts. The name is a working name." />
        <CardBody className="grid gap-3 text-[13px] sm:grid-cols-3">
          <div><Label>Name</Label>{brand.name}</div>
          <div><Label>Tagline</Label>{brand.tagline}</div>
          <div><Label>Introducer term</Label>{brand.scoutTerm}</div>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Demo data" description="Restore every demo account, campaign and introduction to its starting state." />
        <CardBody><form action={resetDemoAction}><Button type="submit">Reset demo data</Button></form></CardBody>
      </Card>
    </div>
  );
}
