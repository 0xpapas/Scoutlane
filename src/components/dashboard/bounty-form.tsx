"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Money } from "@/components/ui/misc";
import { computeSplit, type FeeSchedule } from "@/lib/domain/money";
import { SECTOR_LABEL, SECTORS, SENIORITY, SENIORITY_LABEL, WORK_MODE_LABEL, WORK_MODES } from "@/lib/domain/sectors";
import { bountyDraftSchema } from "@/lib/validation/schemas";

const lines = (v: FormDataEntryValue | null) => String(v ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
const num = (v: FormDataEntryValue | null) => (v === null || v === "" ? undefined : Number(v));

export function BountyForm({ fee }: { fee: FeeSchedule }) {
  const [amount, setAmount] = useState(20_000);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  let split: ReturnType<typeof computeSplit> | null = null;
  try { split = computeSplit(Math.round(amount) * 100, fee); } catch { split = null; }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const r = bountyDraftSchema.safeParse({
      title: f.get("title"), sector: f.get("sector"), seniority: f.get("seniority"), workMode: f.get("workMode"),
      locations: lines(f.get("locations")), summary: f.get("summary"), description: f.get("description"),
      mustHave: lines(f.get("mustHave")), niceToHave: lines(f.get("niceToHave")),
      skills: String(f.get("skills") ?? "").split(",").map((s) => s.trim()).filter(Boolean),
      salaryMin: num(f.get("salaryMin")), salaryMax: num(f.get("salaryMax")),
      bountyAmount: num(f.get("bountyAmount")), guaranteeDays: num(f.get("guaranteeDays")),
    });
    if (!r.success) {
      const next: Record<string, string> = {};
      for (const i of r.error.issues) next[String(i.path[0])] ??= i.message;
      setErrors(next); setSaved(false); return;
    }
    setErrors({}); setSaved(true);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4 lg:grid-cols-[1fr_260px]">
      <div className="space-y-4">
        <Card>
          <CardHeader title="Role" />
          <CardBody className="grid gap-3 sm:grid-cols-3">
            <Field label="Title" htmlFor="title" error={errors.title} className="sm:col-span-3"><Input id="title" name="title" placeholder="Senior Software Engineer, Payments" /></Field>
            <Field label="Sector" htmlFor="sector"><Select id="sector" name="sector">{SECTORS.map((s) => <option key={s} value={s}>{SECTOR_LABEL[s]}</option>)}</Select></Field>
            <Field label="Seniority" htmlFor="seniority"><Select id="seniority" name="seniority" defaultValue="senior">{SENIORITY.map((s) => <option key={s} value={s}>{SENIORITY_LABEL[s]}</option>)}</Select></Field>
            <Field label="Work mode" htmlFor="workMode"><Select id="workMode" name="workMode">{WORK_MODES.map((m) => <option key={m} value={m}>{WORK_MODE_LABEL[m]}</option>)}</Select></Field>
            <Field label="Locations" htmlFor="locations" hint="One per line" className="sm:col-span-1"><Textarea id="locations" name="locations" rows={2} className="min-h-0" /></Field>
            <Field label="Salary min (USD)" htmlFor="salaryMin"><Input id="salaryMin" name="salaryMin" type="number" min={0} step={5000} /></Field>
            <Field label="Salary max (USD)" htmlFor="salaryMax" error={errors.salaryMax}><Input id="salaryMax" name="salaryMax" type="number" min={0} step={5000} /></Field>
            <Field label="Summary" htmlFor="summary" error={errors.summary} hint="One or two sentences shown in the marketplace" className="sm:col-span-3"><Input id="summary" name="summary" /></Field>
            <Field label="Description" htmlFor="description" error={errors.description} className="sm:col-span-3"><Textarea id="description" name="description" rows={6} /></Field>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Requirements" />
          <CardBody className="grid gap-3 sm:grid-cols-2">
            <Field label="Must have" htmlFor="mustHave" hint="One per line" error={errors.mustHave}><Textarea id="mustHave" name="mustHave" rows={4} /></Field>
            <Field label="Nice to have" htmlFor="niceToHave" hint="One per line"><Textarea id="niceToHave" name="niceToHave" rows={4} /></Field>
            <Field label="Skills" htmlFor="skills" hint="Comma separated" className="sm:col-span-2"><Input id="skills" name="skills" placeholder="Go, Postgres, Kafka" /></Field>
          </CardBody>
        </Card>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-16 lg:self-start">
        <Card>
          <CardHeader title="Bounty" />
          <CardBody className="space-y-3">
            <Field label="Total bounty (USD)" htmlFor="bountyAmount" error={errors.bountyAmount}>
              <Input id="bountyAmount" name="bountyAmount" type="number" min={2000} step={1000} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
            </Field>
            <Field label="Guarantee period (days)" htmlFor="guaranteeDays"><Input id="guaranteeDays" name="guaranteeDays" type="number" defaultValue={90} min={0} max={365} /></Field>
            <dl className="space-y-1 border-t pt-3 text-[12.5px]">
              <div className="flex justify-between"><dt className="text-fg-muted">Scout receives</dt><dd>{split ? <Money cents={split.scoutRewardCents} className="text-accent" /> : "—"}</dd></div>
              <div className="flex justify-between"><dt className="text-fg-muted">Platform fee ({fee.platformFeeBps / 100}%)</dt><dd>{split ? <Money cents={split.platformFeeCents} /> : "—"}</dd></div>
            </dl>
            <p className="text-[11.5px] text-fg-subtle">Nothing is charged now. You commit to pay only when a submitted candidate is hired and stays through the guarantee period.</p>
          </CardBody>
        </Card>
        <Button type="submit" variant="primary" className="w-full">Submit for review</Button>
        {saved && <p role="status" className="text-[12px] text-accent">Valid draft (demo — not saved). In production this is queued for admin review.</p>}
      </aside>
    </form>
  );
}
