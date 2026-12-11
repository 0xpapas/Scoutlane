import { Button } from "@/components/ui/button";
import { ActionForm } from "./action-form";
import type { ActionResult } from "@/server/actions";

type Action = (prev: ActionResult, fd: FormData) => Promise<ActionResult>;

/** A row of one-click admin decisions, each a separate form bound to the same action. */
export function DecisionButtons({ action, hidden, field = "status", options }: {
  action: Action; hidden: Record<string, string>; field?: string; options: { value: string; label: string; primary?: boolean }[];
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {options.map((o) => (
        <ActionForm key={o.value} action={action} hidden={{ ...hidden, [field]: o.value }}>
          <Button size="sm" type="submit" variant={o.primary ? "primary" : "secondary"}>{o.label}</Button>
        </ActionForm>
      ))}
    </div>
  );
}
