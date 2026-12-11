import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/layout/site-header";
import { ActionForm } from "@/components/dashboard/action-form";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Money, PageSkeleton } from "@/components/ui/misc";
import { brand } from "@/config/brand";
import { RELATIONSHIPS } from "@/lib/domain/industries";
import { STATUS_LABEL } from "@/lib/domain/introduction-status";
import { consentAction } from "@/server/actions";
import { getConsentRequest } from "@/server/queries";

export const metadata = { title: "Confirm an introduction", robots: { index: false } };

/**
 * The prospect's confirmation page (double opt-in, step 2). In production the
 * link in the prospect's email carries a single-use signed token; in this demo
 * it is opened from the Scout's introduction page.
 */
export default function ConsentPage({ params }: PageProps<"/consent/[id]">) {
  return <Container className="max-w-xl"><Suspense fallback={<PageSkeleton />}><Body params={params} /></Suspense></Container>;
}

async function Body({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await getConsentRequest(id);
  if (!r) notFound();
  if (!r.open) {
    return (
      <Card><CardBody className="py-8 text-center">
        <h1 className="text-lg font-semibold">This request is closed</h1>
        <p className="mt-1 text-[13px] text-fg-muted">Current status: {STATUS_LABEL[r.status]}. Thank you — there&apos;s nothing more you need to do.</p>
      </CardBody></Card>
    );
  }
  return (
    <div className="space-y-4">
      <p className="text-[12px] text-fg-subtle">Demo of the email link a prospect receives · {brand.name}</p>
      <h1 className="text-xl font-semibold tracking-tight">Hi {r.prospectFirstName}, would you like to be introduced to {r.companyName}?</h1>
      <Card>
        <CardBody className="space-y-3 text-[13.5px]">
          <p><span className="font-medium">{r.scoutName}</span> ({r.scoutHeadline}) would like to introduce you to <span className="font-medium">{r.companyName}</span>.</p>
          <p className="text-fg-muted">{r.companyDescription}</p>
          <p className="rounded-md bg-surface-2 px-3 py-2 text-[12.5px]">
            Disclosure: {r.scoutName} may receive a referral reward of up to <Money cents={r.scoutRewardCents} /> from {r.companyName} if a meeting takes place{r.scoutDealRewardCents ? <>, and a further <Money cents={r.scoutDealRewardCents} /> if you later become a customer</> : null}.
            You are under no obligation to buy anything.
          </p>
          <p className="text-[12.5px] text-fg-muted">
            If you agree, {r.companyName} will receive your name, title and work email so you can arrange a conversation. Nothing is shared if you decline.
          </p>
        </CardBody>
      </Card>
      <ActionForm action={consentAction} hidden={{ introductionId: r.id }} className="space-y-3">
        <label className="flex items-start gap-2 text-[13px]">
          <input type="checkbox" name="relationshipConfirmed" className="mt-0.5 size-3.5 accent-[var(--fg)]" />
          <span>I know {r.scoutName} — {RELATIONSHIPS[r.relationship].toLowerCase()}, for about {r.relationshipYears} year{r.relationshipYears === 1 ? "" : "s"}.</span>
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" name="decision" value="accept" variant="primary">Yes, introduce me</Button>
          <Button type="submit" name="decision" value="decline">No thanks</Button>
        </div>
        <p className="text-[12px] text-fg-subtle">You can withdraw consent or ask us to delete your information at any time.</p>
      </ActionForm>
    </div>
  );
}
