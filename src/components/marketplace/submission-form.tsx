"use client";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { candidateSubmissionSchema } from "@/lib/validation/schemas";

// Fixture bounty ids aren't UUIDs; the real form posts the database id.
const DEMO_UUID = "6f1c2b8e-3d4a-4f5b-9c6d-7e8f9a0b1c2d";

export function SubmissionForm({ bountyId, orgName, mustHave }: { bountyId: string; orgName: string; mustHave: string[] }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const parsed = candidateSubmissionSchema.safeParse({
      bountyId: DEMO_UUID,
      fullName: f.get("fullName"),
      email: f.get("email"),
      phone: f.get("phone") || undefined,
      linkedinUrl: f.get("linkedinUrl") || undefined,
      githubUrl: f.get("githubUrl") || undefined,
      currentTitle: f.get("currentTitle"),
      currentCompany: f.get("currentCompany") || undefined,
      location: f.get("location"),
      yearsExperience: f.get("yearsExperience") === "" ? undefined : Number(f.get("yearsExperience")),
      pitch: f.get("pitch"),
      relationship: f.get("relationship"),
      consentAttested: f.get("consentAttested") === "on" ? true : false,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0])] ??= issue.message;
      setErrors(next);
      return;
    }
    setErrors({});
    setDone(true);
  }

  if (done) {
    return (
      <Card>
        <CardBody className="flex gap-3 py-5">
          <CheckCircle2 className="size-5 shrink-0 text-accent" />
          <div className="space-y-1 text-[13px]">
            <p className="font-medium">Submission validated (demo — nothing was saved or sent).</p>
            <p className="text-fg-muted">
              In production this creates the candidate record, runs the duplicate check, and emails the candidate a consent link.
              {` ${orgName}`} sees the submission only after the candidate confirms. Bounty ref <span className="font-mono">{bountyId}</span>.
            </p>
          </div>
        </CardBody>
      </Card>
    );
  }

  const err = (k: string) => (errors[k] ? { "aria-invalid": true, "aria-describedby": `${k}-error` } : {});

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <Card>
        <CardHeader title="Candidate" description="Contact details are used for consent and duplicate detection. They are never shown to other scouts." />
        <CardBody className="grid gap-3 sm:grid-cols-2">
          <Field label="Full name" htmlFor="fullName" error={errors.fullName}><Input id="fullName" name="fullName" autoComplete="off" {...err("fullName")} /></Field>
          <Field label="Email" htmlFor="email" error={errors.email}><Input id="email" name="email" type="email" autoComplete="off" {...err("email")} /></Field>
          <Field label="Current title" htmlFor="currentTitle" error={errors.currentTitle}><Input id="currentTitle" name="currentTitle" {...err("currentTitle")} /></Field>
          <Field label="Current company" htmlFor="currentCompany" hint="Optional"><Input id="currentCompany" name="currentCompany" /></Field>
          <Field label="Location" htmlFor="location" error={errors.location}><Input id="location" name="location" {...err("location")} /></Field>
          <Field label="Years of experience" htmlFor="yearsExperience" error={errors.yearsExperience}><Input id="yearsExperience" name="yearsExperience" type="number" min={0} max={60} {...err("yearsExperience")} /></Field>
          <Field label="LinkedIn URL" htmlFor="linkedinUrl" hint="Optional · https://" error={errors.linkedinUrl}><Input id="linkedinUrl" name="linkedinUrl" {...err("linkedinUrl")} /></Field>
          <Field label="GitHub URL" htmlFor="githubUrl" hint="Optional · https://" error={errors.githubUrl}><Input id="githubUrl" name="githubUrl" {...err("githubUrl")} /></Field>
          <Field label="Résumé" htmlFor="resume" hint="PDF or DOCX, max 10 MB. Stored privately; employers get time-limited links." className="sm:col-span-2">
            <Input id="resume" name="resume" type="file" accept=".pdf,.docx" className="h-auto py-1.5" disabled />
          </Field>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Your recommendation" description={`Address the must-haves: ${mustHave.join("; ")}.`} />
        <CardBody className="space-y-3">
          <Field label="How do you know this candidate?" htmlFor="relationship" error={errors.relationship}>
            <Select id="relationship" name="relationship" defaultValue="" {...err("relationship")}>
              <option value="" disabled>Select…</option>
              <option value="worked_together">Worked together directly</option>
              <option value="professional_network">Professional network</option>
              <option value="referral">Referred to me</option>
              <option value="sourced">Sourced and screened</option>
            </Select>
          </Field>
          <Field label="Pitch" htmlFor="pitch" hint="At least 40 characters. Be specific: what have they built, and why this role?" error={errors.pitch}>
            <Textarea id="pitch" name="pitch" rows={6} {...err("pitch")} />
          </Field>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <label className="flex gap-2.5 text-[13px]">
            <input type="checkbox" name="consentAttested" className="mt-0.5 accent-[var(--accent)]" aria-describedby={errors.consentAttested ? "consentAttested-error" : undefined} />
            <span>
              The candidate has agreed to be introduced to <b>{orgName}</b> for this role, and I understand they will be asked to confirm by email.
              They can withdraw consent or request deletion at any time.
            </span>
          </label>
          {errors.consentAttested && <p id="consentAttested-error" className="mt-1.5 text-[12px] text-danger">{errors.consentAttested}</p>}
        </CardBody>
      </Card>

      <div className="flex justify-end gap-2">
        <Button type="submit" variant="accent">Submit candidate</Button>
      </div>
    </form>
  );
}
