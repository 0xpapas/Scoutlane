"use client";
import { Button } from "@/components/ui/button";
import { Field, Select, Textarea } from "@/components/ui/form";
import { reportAction } from "@/server/actions";
import { ActionForm } from "./action-form";

/** Report fraud, a conduct problem or another integrity issue. Goes to the admin dispute queue. */
export function ReportForm({ introductionId, area }: { introductionId: string; area: "scout" | "company" }) {
  return (
    <details className="group">
      <summary className="cursor-pointer text-[12.5px] text-fg-muted hover:text-fg">Report a problem with this introduction</summary>
      <ActionForm action={reportAction} hidden={{ introductionId, area }} className="mt-3 space-y-2" success="Reported. Our team will review it.">
        <Field label="What kind of problem?" htmlFor={`kind-${introductionId}`}>
          <Select id={`kind-${introductionId}`} name="kind" defaultValue="conduct">
            <option value="fraud">Suspected fraud or fake relationship</option>
            <option value="conduct">Conduct or spam</option>
            <option value="attribution">Attribution</option>
            <option value="qualification">Meeting quality or qualification</option>
            <option value="payment">Payment</option>
            <option value="other">Other</option>
          </Select>
        </Field>
        <Field label="Details" htmlFor={`desc-${introductionId}`} hint="At least 20 characters. Only our team sees this.">
          <Textarea id={`desc-${introductionId}`} name="description" className="min-h-16" />
        </Field>
        <Button type="submit" size="sm">Send report</Button>
      </ActionForm>
    </details>
  );
}
