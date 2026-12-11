import { Suspense } from "react";
import { PageHeader } from "@/components/layout/site-header";
import { ExclusionManager } from "@/components/dashboard/exclusions";
import { SettingsSections } from "@/components/dashboard/settings-placeholder";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Label, PageSkeleton, VerificationBadge } from "@/components/ui/misc";
import { COMPANY_SIZES, INDUSTRIES } from "@/lib/domain/industries";
import { getCompanyExclusions, getCurrentCompany } from "@/server/queries";

export const metadata = { title: "Company settings" };

export default function CompanySettings() {
  return (
    <div className="space-y-5">
      <PageHeader title="Company settings" />
      <Suspense fallback={<PageSkeleton />}><Body /></Suspense>
    </div>
  );
}

async function Body() {
  const [{ org }, exclusions] = await Promise.all([getCurrentCompany(), getCompanyExclusions()]);
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title="Company profile" action={<VerificationBadge status={org.verification} />} />
        <CardBody className="grid gap-3 text-[13px] sm:grid-cols-2">
          <div><Label>Name</Label>{org.name}</div>
          <div><Label>Website</Label><span className="font-mono text-[12.5px]">{org.website}</span></div>
          <div><Label>Industry</Label>{INDUSTRIES[org.industry]}</div>
          <div><Label>Size</Label>{COMPANY_SIZES[org.companySize]}</div>
          <div className="sm:col-span-2"><Label>About</Label>{org.description}</div>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Exclusion list" description="Customers, open opportunities and do-not-contact accounts. Introductions to these domains (and their subdomains) are flagged. This list is private: Scouts never see it." />
        <CardBody><ExclusionManager items={exclusions} /></CardBody>
      </Card>
      <SettingsSections sections={[
        { title: "Billing", body: "How charges are settled once live payments are approved.", items: ["Payment method", "Invoice recipients", "Purchase order number", "Tax details"] },
        { title: "Security", body: "Access to your workspace.", items: ["Single sign-on", "Allowed email domains", "Session length"] },
      ]} />
    </div>
  );
}
