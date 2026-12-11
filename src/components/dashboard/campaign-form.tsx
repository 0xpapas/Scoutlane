"use client";
import { startTransition, useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Money } from "@/components/ui/misc";
import { COMPANY_SIZES, INDUSTRIES, PERSONAS, REGIONS } from "@/lib/domain/industries";
import { computeSplit, formatBps, type FeeSchedule } from "@/lib/domain/money";
import { createCampaignAction, type ActionResult } from "@/server/actions";

function Checks({ name, options, error, defaults = [] }: { name: string; options: Record<string, string>; error?: string; defaults?: string[] }) {
  return (
    <div>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
        {Object.entries(options).map(([k, v]) => (
          <label key={k} className="flex items-center gap-1.5 text-[13px]">
            <input type="checkbox" name={name} value={k} defaultChecked={defaults.includes(k)} className="size-3.5 accent-[var(--fg)]" />
            {v}
          </label>
        ))}
      </div>
      {error && <p className="mt-1 text-[12px] text-danger">{error}</p>}
    </div>
  );
}

function safeSplit(dollars: number, fee: FeeSchedule) {
  try {
    return dollars > 0 ? computeSplit(Math.round(dollars) * 100, fee) : null;
  } catch {
    return null;
  }
}

export function CampaignForm({ productOverview, fee }: { productOverview: string; fee: FeeSchedule }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(createCampaignAction, {});
  const [meeting, setMeeting] = useState(750);
  const [bonus, setBonus] = useState(5000);
  const [maxIntros, setMaxIntros] = useState(20);
  const [type, setType] = useState<"icp" | "account_list">("icp");
  const e = state.fieldErrors ?? {};
  const m = safeSplit(meeting, fee);
  const d = safeSplit(bonus, fee);

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.currentTarget, (ev.nativeEvent as SubmitEvent).submitter);
        startTransition(() => action(fd));
      }}
    >
      <Card>
        <CardHeader title="Campaign" description="What you sell and who you want to meet. Scouts read this before deciding who to introduce." />
        <CardBody className="grid gap-3">
          <Field label="Campaign title" htmlFor="title" error={e.title} hint="e.g. Contact-center leaders at large insurers">
            <Input id="title" name="title" aria-invalid={Boolean(e.title)} />
          </Field>
          <Field label="One-line summary" htmlFor="summary" error={e.summary}>
            <Input id="summary" name="summary" aria-invalid={Boolean(e.summary)} />
          </Field>
          <Field label="Product or service overview" htmlFor="productOverview" error={e.productOverview}>
            <Textarea id="productOverview" name="productOverview" defaultValue={productOverview} aria-invalid={Boolean(e.productOverview)} />
          </Field>
          <fieldset>
            <legend className="mb-1.5 text-[12.5px] font-medium">Campaign type</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {([["icp", "Ideal customer profile", "Any company that fits your criteria."], ["account_list", "Target account list", "Only the named companies you list."]] as const).map(([v, label, hint]) => (
                <label key={v} className="flex cursor-pointer gap-2 rounded-md border px-3 py-2 has-checked:border-fg">
                  <input type="radio" name="campaignType" value={v} checked={type === v} onChange={() => setType(v)} className="mt-1 accent-[var(--fg)]" />
                  <span><span className="block text-[13px] font-medium">{label}</span><span className="text-[12px] text-fg-muted">{hint}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Who you want to meet" />
        <CardBody className="grid gap-4">
          <Field label="Target industries" htmlFor="targetIndustries"><Checks name="targetIndustries" options={INDUSTRIES} error={e.targetIndustries} /></Field>
          <Field label="Company size" htmlFor="targetCompanySizes"><Checks name="targetCompanySizes" options={COMPANY_SIZES} error={e.targetCompanySizes} /></Field>
          <Field label="Markets" htmlFor="targetRegions"><Checks name="targetRegions" options={REGIONS} error={e.targetRegions} defaults={["north_america"]} /></Field>
          <Field label="Seniority (optional)" htmlFor="targetPersonas"><Checks name="targetPersonas" options={PERSONAS} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Decision-maker titles" htmlFor="targetTitles" error={e.targetTitles} hint="One per line.">
              <Textarea id="targetTitles" name="targetTitles" placeholder={"Chief Operating Officer\nVP of Customer Experience"} />
            </Field>
            {type === "account_list" && (
              <Field label="Target accounts" htmlFor="targetAccounts" error={e.targetAccounts} hint="One per line: Company name, domain">
                <Textarea id="targetAccounts" name="targetAccounts" placeholder={"Acme Insurance, acme.example"} />
              </Field>
            )}
            <Field label="Qualification requirements" htmlFor="qualificationCriteria" error={e.qualificationCriteria} hint="What makes a meeting count. One per line.">
              <Textarea id="qualificationCriteria" name="qualificationCriteria" />
            </Field>
            <Field label="Disqualification criteria (optional)" htmlFor="disqualificationCriteria" hint="Existing customers are excluded automatically from your private exclusion list.">
              <Textarea id="disqualificationCriteria" name="disqualificationCriteria" />
            </Field>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Rewards and budget" description={`Platform fee: ${formatBps(fee.platformFeeBps)} of each payable event, included in the amount you set. You pay only for verified meetings (and closed deals, if you offer a bonus).`} />
        <CardBody className="grid gap-3 sm:grid-cols-2">
          <Field label="Qualified meeting reward (USD)" htmlFor="meetingBounty" error={e.meetingBounty}>
            <Input id="meetingBounty" name="meetingBounty" type="number" min={100} step={50} value={meeting} onChange={(ev) => setMeeting(Number(ev.target.value))} />
          </Field>
          <Field label="Closed-deal bonus (optional, USD)" htmlFor="dealBonus" error={e.dealBonus}>
            <Input id="dealBonus" name="dealBonus" type="number" min={0} step={500} value={bonus || ""} onChange={(ev) => setBonus(Number(ev.target.value))} />
          </Field>
          <Field label="Maximum introductions" htmlFor="maxIntroductions" error={e.maxIntroductions} hint="The most you'll approve.">
            <Input id="maxIntroductions" name="maxIntroductions" type="number" min={1} value={maxIntros} onChange={(ev) => setMaxIntros(Number(ev.target.value))} />
          </Field>
          <Field label="Total campaign budget (USD)" htmlFor="budget" error={e.budget} hint="For meeting rewards. Approvals stop when it's used up.">
            <Input id="budget" name="budget" type="number" min={100} step={100} defaultValue={15000} />
          </Field>
          <Field label="Campaign closes on" htmlFor="expiresOn" error={e.expiresOn}>
            <Input id="expiresOn" name="expiresOn" type="date" />
          </Field>
          <dl className="grid grid-cols-3 gap-2 self-end rounded-md bg-surface-2 px-3 py-2 text-[12px] sm:col-span-2">
            <div><dt className="text-fg-subtle">You pay per meeting</dt><dd className="font-mono tabular text-[14px] text-fg">{m ? <Money cents={m.grossCents} /> : "—"}</dd></div>
            <div><dt className="text-fg-subtle">Scout receives</dt><dd className="font-mono tabular text-[14px] text-fg">{m ? <Money cents={m.scoutRewardCents} /> : "—"}</dd></div>
            <div><dt className="text-fg-subtle">Platform fee</dt><dd className="font-mono tabular text-[14px] text-fg">{m ? <Money cents={m.platformFeeCents} /> : "—"}</dd></div>
            {d && <p className="col-span-3 text-fg-muted">Closed deal: you pay <Money cents={d.grossCents} />, Scout receives <Money cents={d.scoutRewardCents} />.</p>}
            {m && <p className="col-span-3 text-fg-muted">At most {maxIntros} meetings = <Money cents={m.grossCents * (maxIntros || 0)} /> in meeting rewards.</p>}
          </dl>
        </CardBody>
      </Card>

      {state.error && <p role="alert" className="text-[13px] text-danger">{state.error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="submit" name="intent" value="draft" disabled={pending}>Save draft</Button>
        <Button type="submit" name="intent" value="submit" variant="primary" disabled={pending}>Submit for review</Button>
      </div>
    </form>
  );
}
