"use client";
import { useActionState } from "react";
import type { ActionResult } from "@/server/actions";
import { cn } from "@/lib/utils";

type Action = (prev: ActionResult, fd: FormData) => Promise<ActionResult>;

/**
 * A small form bound to a Server Action, with hidden fields and an inline
 * error. Children render the visible inputs and buttons.
 */
export function ActionForm({ action, hidden, children, className, success }: {
  action: Action; hidden?: Record<string, string>; children: React.ReactNode; className?: string; success?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className={cn("space-y-2", className)} aria-busy={pending}>
      {Object.entries(hidden ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <fieldset disabled={pending} className="contents">{children}</fieldset>
      {state.error && <p role="alert" className="text-[12px] text-danger">{state.error}</p>}
      {state.ok && success && <p role="status" className="text-[12px] text-fg">✓ {success}</p>}
    </form>
  );
}
