"use client";
import { ShieldCheck } from "lucide-react";
import { startTransition, useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Money } from "@/components/ui/misc";
import { COMPANY_SIZES, INDUSTRIES, RELATIONSHIPS } from "@/lib/domain/industries";
import { proposeIntroductionAction, type ActionResult } from "@/server/actions";

function Check({ name, children, error }: { name: string; children: React.ReactNode; error?: string }) {
  return (
    <div>
      <label className="flex items-start gap-2 text-[13px]">
        <input type="checkbox" name={name} className="mt-0.5 size-3.5 accent-[var(--fg)]" aria-invalid={Boolean(error)} />
        <span>{children}</span>
      </label>
      {error && <p className="ml-5.5 mt-0.5 text-[12px] text-danger">{error}</p>}
    </div>
  );
}

export function IntroductionForm({ campaignId, companyName, rewardCents }: { campaignId: string; companyName: string; rewardCents: number }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(proposeIntroductionAction, {});
  const [conflict, setConflict] = useState(false);
  const e = state.fieldErrors ?? {};
  const err = (k: string) => (e[k] ? { "aria-invalid": true as const, "aria-describedby": `${k}-error` } : {});

  return (
    <form
      className="space-y-4"
      noValidate
      // Submit without React's automatic form reset, so a validation error never wipes what was typed.
      onSubmit={(ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.currentTarget);
        startTransition(() => action(fd));
      }}
    >
      <input type="hidden" name="campaignId" value={campaignId} />

      <Card>
        <CardHeader
          title="Who are you introducing?"
          description={`${companyName} sees only the title, company and your relationship until this person confirms. Their name and contact details stay private until then.`}
        />
        <CardBody className="grid gap-3 sm:grid-cols-2">
          <Field label="Full name" htmlFor="fullName" error={e.fullName}><Input id="fullName" name="fullName" autoComplete="off" {...err("fullName")} /></Field>
          <Field label="Work email" htmlFor="email" error={e.email} hint="Used to send their confirmation link and to detect duplicates."><Input id="email" name="email" type="email" autoComplete="off" {...err("email")} /></Field>
          <Field label="Job title" htmlFor="title" error={e.title}><Input id="title" name="title" {...err("title")} /></Field>
          <Field label="LinkedIn (optional)" htmlFor="linkedinUrl" error={e.linkedinUrl}><Input id="linkedinUrl" name="linkedinUrl" placeholder="https://www.linkedin.com/in/…" {...err("linkedinUrl")} /></Field>
          <Field label="Company" htmlFor="companyName" error={e.companyName}><Input id="companyName" name="companyName" {...err("companyName")} /></Field>
          <Field label="Company website" htmlFor="companyDomain" error={e.companyDomain} hint="e.g. acme.com"><Input id="companyDomain" name="companyDomain" {...err("companyDomain")} /></Field>
          <Field label="Company size" htmlFor="companySize" error={e.companySize}>
            <Select id="companySize" name="companySize" defaultValue="" {...err("companySize")}>
              <option value="" disabled>Choose…</option>
              {Object.entries(COMPANY_SIZES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
          <Field label="Industry" htmlFor="industry" error={e.industry}>
            <Select id="industry" name="industry" defaultValue="" {...err("industry")}>
              <option value="" disabled>Choose…</option>
              {Object.entries(INDUSTRIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
          <Field label="Phone (optional)" htmlFor="phone" error={e.phone}><Input id="phone" name="phone" type="tel" autoComplete="off" /></Field>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Your relationship and why now" description="Specific, verifiable detail is what gets introductions approved. The prospect will be asked to confirm this relationship." />
        <CardBody className="grid gap-3 sm:grid-cols-2">
          <Field label="How do you know them?" htmlFor="relationship" error={e.relationship}>
            <Select id="relationship" name="relationship" defaultValue="" {...err("relationship")}>
              <option value="" disabled>Choose…</option>
              {Object.entries(RELATIONSHIPS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
          <Field label="Years you've known them" htmlFor="relationshipYears" error={e.relationshipYears}>
            <Input id="relationshipYears" name="relationshipYears" type="number" min={0} max={60} inputMode="numeric" {...err("relationshipYears")} />
          </Field>
          <Field className="sm:col-span-2" label="Describe the relationship" htmlFor="relationshipContext" error={e.relationshipContext} hint="Where you worked together, how often you speak. At least 40 characters.">
            <Textarea id="relationshipContext" name="relationshipContext" className="min-h-20" {...err("relationshipContext")} />
          </Field>
          <Field className="sm:col-span-2" label="Why this company, why now?" htmlFor="relevanceNote" error={e.relevanceNote} hint="The problem they've told you about and how it matches the campaign's qualification criteria.">
            <Textarea id="relevanceNote" name="relevanceNote" {...err("relevanceNote")} />
          </Field>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Disclosures" description="Required on every introduction." />
        <CardBody className="space-y-3">
          <label className="flex items-start gap-2 text-[13px]">
            <input type="checkbox" name="hasConflict" checked={conflict} onChange={(ev) => setConflict(ev.target.checked)} className="mt-0.5 size-3.5 accent-[var(--fg)]" />
            <span>I have a potential conflict of interest (for example: I&apos;m paid by the prospect&apos;s company, I&apos;m a close relative, or I hold a stake in either company).</span>
          </label>
          {conflict && (
            <Field label="Describe the conflict" htmlFor="conflictDetails" error={e.conflictDetails}>
              <Textarea id="conflictDetails" name="conflictDetails" className="min-h-16" {...err("conflictDetails")} />
            </Field>
          )}
          <div className="space-y-2 border-t pt-3">
            <Check name="attestRelationship" error={e.attestRelationship}>I personally know this person through the relationship described above. I did not find them through a list, database or cold outreach.</Check>
            <Check name="attestPermission" error={e.attestPermission}>They have told me they are open to hearing about this introduction. I understand they will be asked to confirm before {companyName} sees their details.</Check>
            <Check name="attestPolicy" error={e.attestPolicy}>Receiving a reward for this introduction is allowed by my employer&apos;s policies and applicable law, and the reward will be disclosed to the prospect.</Check>
          </div>
        </CardBody>
      </Card>

      <div className="flex flex-col gap-3 rounded-lg border bg-surface-2/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-[12.5px] text-fg-muted">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            You earn <Money cents={rewardCents} className="text-fg" /> only after a qualified meeting happens and is verified.
            Submitting contact details alone never earns a reward.
          </span>
        </p>
        <Button type="submit" variant="primary" disabled={pending} className="shrink-0">{pending ? "Submitting…" : "Propose introduction"}</Button>
      </div>
      {state.error && <p role="alert" className="text-[13px] text-danger">{state.error}</p>}
    </form>
  );
}
