import { formatMoney } from "@/lib/domain/money";
import { STATUS_LABEL, STATUS_TONE, type SubmissionStatus } from "@/lib/domain/submission-status";
import { cn, initials } from "@/lib/utils";
import { Badge } from "./badge";

export function Money({ cents, className, compact }: { cents: number; className?: string; compact?: boolean }) {
  return <span className={cn("font-mono tabular", className)}>{formatMoney(cents, "USD", { compact })}</span>;
}

export function StatusBadge({ status }: { status: SubmissionStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-surface-2 font-mono text-[11px] font-medium text-fg-muted ring-1 ring-inset ring-border",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

export function VerifiedMark({ verified }: { verified: boolean }) {
  if (!verified) return null;
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 text-accent" role="img" aria-label="Verified">
      <path fill="currentColor" d="M8 0l1.9 1.4 2.3-.2.8 2.2 2 1.2-.6 2.3.6 2.3-2 1.2-.8 2.2-2.3-.2L8 16l-1.9-1.4-2.3.2-.8-2.2-2-1.2.6-2.3L1 6.8l2-1.2.8-2.2 2.3.2z" />
      <path fill="none" stroke="var(--surface)" strokeWidth="1.6" d="M5 8.2l2 2 4-4.2" />
    </svg>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed px-6 py-10 text-center">
      <p className="text-[13px] font-medium">{title}</p>
      {children && <div className="mt-1 text-[12.5px] text-fg-muted">{children}</div>}
    </div>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded border bg-surface-2 px-1 font-mono text-[11px] text-fg-muted">{children}</kbd>;
}
