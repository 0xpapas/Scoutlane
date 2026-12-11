"use client";
import { X } from "lucide-react";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import type { Exclusion } from "@/data/fixtures";
import { addExclusionAction, removeExclusionAction } from "@/server/actions";
import { ActionForm } from "./action-form";

const KIND = { customer: "Existing customer", open_opportunity: "Open opportunity", do_not_contact: "Do not contact" } as const;

export function ExclusionManager({ items }: { items: Exclusion[] }) {
  const [pending, start] = useTransition();
  return (
    <div className="space-y-4">
      <ul className="divide-y rounded-md border">
        {items.map((e) => (
          <li key={e.domain} className="flex items-center justify-between gap-3 px-3 py-2 text-[13px]">
            <div><span className="font-mono">{e.domain}</span> <span className="text-fg-muted">· {KIND[e.kind]}{e.note ? ` · ${e.note}` : ""}</span></div>
            <button type="button" disabled={pending} onClick={() => start(() => removeExclusionAction(e.domain))}
              className="rounded p-1 text-fg-subtle hover:bg-surface-2 hover:text-fg" aria-label={`Remove ${e.domain}`}><X className="size-3.5" /></button>
          </li>
        ))}
        {items.length === 0 && <li className="px-3 py-2 text-[13px] text-fg-muted">No exclusions yet.</li>}
      </ul>
      <ActionForm action={addExclusionAction} className="grid items-end gap-2 sm:grid-cols-[1fr_12rem_1fr_auto]">
        <Field label="Domain" htmlFor="ex-domain"><Input id="ex-domain" name="domain" placeholder="acme.example" /></Field>
        <Field label="Type" htmlFor="ex-kind">
          <Select id="ex-kind" name="kind" defaultValue="customer">{Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
        </Field>
        <Field label="Note (optional)" htmlFor="ex-note"><Input id="ex-note" name="note" /></Field>
        <Button type="submit">Add</Button>
      </ActionForm>
    </div>
  );
}
