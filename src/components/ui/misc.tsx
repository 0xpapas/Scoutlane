import type { VerificationStatus } from "@/data/fixtures";
import { CAMPAIGN_STATUS_LABEL, type CampaignStatus } from "@/lib/domain/campaign";
import {
  DEAL_LABEL, DEAL_TONE, STATUS_LABEL, STATUS_TONE, type DealStage, type IntroductionStatus,
} from "@/lib/domain/introduction-status";
import { formatMoney } from "@/lib/domain/money";
import { cn, initials } from "@/lib/utils";
import { Badge } from "./badge";

export function Money({ cents, className, compact }: { cents: number; className?: string; compact?: boolean }) {
  return <span className={cn("font-mono tabular", className)}>{formatMoney(cents, "USD", { compact })}</span>;
}

export function StatusBadge({ status }: { status: IntroductionStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}

export function DealBadge({ stage }: { stage: DealStage }) {
  if (stage === "none") return null;
  return <Badge tone={DEAL_TONE[stage]}>{DEAL_LABEL[stage]}</Badge>;
}

const CAMPAIGN_TONE: Record<CampaignStatus, "neutral" | "success" | "warning" | "danger" | "info"> = {
  draft: "neutral", pending_review: "info", active: "success", paused: "warning", closed: "neutral", rejected: "danger",
};
export function CampaignStatusBadge({ status }: { status: CampaignStatus }) {
  return <Badge tone={CAMPAIGN_TONE[status]}>{CAMPAIGN_STATUS_LABEL[status]}</Badge>;
}

const VERIFY_TONE: Record<VerificationStatus, "neutral" | "success" | "warning" | "danger" | "info"> = {
  unverified: "neutral", pending: "info", verified: "success", rejected: "danger", suspended: "danger",
};
export function VerificationBadge({ status }: { status: VerificationStatus }) {
  return <Badge tone={VERIFY_TONE[status]}>{status[0].toUpperCase() + status.slice(1)}</Badge>;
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
      {initials(name || "?")}
    </span>
  );
}

export function VerifiedMark({ verified }: { verified: boolean }) {
  if (!verified) return null;
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 shrink-0 text-accent" role="img" aria-label="Verified">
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

/** Small uppercase label above a value. */
export function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("text-[11.5px] font-medium uppercase tracking-wide text-fg-subtle", className)}>{children}</div>;
}

export function Tags({ items, className }: { items: string[]; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-1", className)}>
      {items.map((t) => <Badge key={t} tone="outline">{t}</Badge>)}
    </div>
  );
}

/** Horizontal meter for budget usage. */
export function Meter({ value, max, className, label }: { value: number; max: number; className?: string; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-surface-2", className)} role="meter" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-fg/70" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-surface-2", className)} />;
}

export function PageSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-7 w-64" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((k) => <Skeleton key={k} className="h-20" />)}
      </div>
      <Skeleton className="h-64" />
    </div>
  );
}
