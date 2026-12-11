import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/layout/site-header";
import { BountyForm } from "@/components/dashboard/bounty-form";
import { DEFAULT_FEE_SCHEDULE } from "@/lib/domain/money";

export const metadata: Metadata = { title: "New bounty" };

export default function NewBountyPage() {
  return (
    <Container className="max-w-4xl">
      <PageHeader title="New hiring bounty" description="Drafts are reviewed by the Scoutline team before they appear in the marketplace." />
      <div className="mt-5"><BountyForm fee={DEFAULT_FEE_SCHEDULE} /></div>
    </Container>
  );
}
