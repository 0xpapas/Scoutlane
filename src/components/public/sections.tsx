import { Check } from "lucide-react";
import { Money } from "@/components/ui/misc";
import { brand } from "@/config/brand";
import { computeSplit, DEFAULT_FEE_SCHEDULE, formatBps } from "@/lib/domain/money";
import { cn } from "@/lib/utils";

export function Section({ eyebrow, title, description, children, className }: {
  eyebrow?: string; title: string; description?: string; children: React.ReactNode; className?: string;
}) {
  return (
    <section className={cn("mx-auto w-full max-w-7xl px-4 py-16 sm:px-6", className)}>
      <div className="max-w-2xl">
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
        {description && <p className="mt-2 text-[15px] text-fg-muted">{description}</p>}
      </div>
      <div className="mt-8">{children}</div>
    </section>
  );
}

export function NumberedSteps({ steps }: { steps: { title: string; body: string }[] }) {
  return (
    <ol className="grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((s, k) => (
        <li key={s.title} className="bg-bg px-5 py-5">
          <div className="font-mono text-[12px] text-fg-subtle">{String(k + 1).padStart(2, "0")}</div>
          <div className="mt-3 text-[14px] font-medium">{s.title}</div>
          <p className="mt-1 text-[13px] text-fg-muted">{s.body}</p>
        </li>
      ))}
    </ol>
  );
}

export const SAFEGUARDS = [
  { title: "Double opt-in", body: "The company approves first. Then the prospect confirms by email before anyone sees their name or contact details." },
  { title: "Relationship verification", body: `Every ${brand.scoutTerm} describes how they know the prospect, and the prospect confirms it. Mismatches are flagged for review.` },
  { title: "Paid on meetings, not contacts", body: "Rewards exist only after a meeting has happened, the company has confirmed it and our team has verified it." },
  { title: "Existing-customer exclusions", body: "Companies privately list current customers and open opportunities. Matching introductions are flagged automatically." },
  { title: "Duplicate protection", body: `The first ${brand.scoutTerm} to introduce someone owns that introduction for 180 days. Later duplicates are caught without revealing who owns it.` },
  { title: "Disclosure and conflicts", body: "Prospects are told the Scout may be rewarded. Scouts disclose conflicts of interest and confirm rewards are allowed by their employer." },
];

export function Safeguards({ items = SAFEGUARDS }: { items?: typeof SAFEGUARDS }) {
  return (
    <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((s) => (
        <li key={s.title} className="flex gap-3">
          <Check className="mt-0.5 size-4 shrink-0 text-fg" aria-hidden />
          <div>
            <div className="text-[14px] font-medium">{s.title}</div>
            <p className="mt-0.5 text-[13px] text-fg-muted">{s.body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** The illustrative $750 transaction, computed from the real fee rules. */
export function EconomicsExample({ meetingCents = 75_000 }: { meetingCents?: number }) {
  const s = computeSplit(meetingCents, DEFAULT_FEE_SCHEDULE);
  const rows = [
    { label: "Company pays for one verified meeting", cents: s.grossCents, strong: true },
    { label: `${brand.scoutTerm} earns`, cents: s.scoutRewardCents },
    { label: `${brand.name} fee (${formatBps(DEFAULT_FEE_SCHEDULE.platformFeeBps)})`, cents: s.platformFeeCents },
  ];
  return (
    <dl className="divide-y rounded-lg border bg-surface">
      {rows.map((r) => (
        <div key={r.label} className="flex items-baseline justify-between gap-4 px-4 py-3">
          <dt className={cn("text-[13px]", r.strong ? "font-medium" : "text-fg-muted")}>{r.label}</dt>
          <dd><Money cents={r.cents} className={cn("text-[15px]", r.strong && "font-medium")} /></dd>
        </div>
      ))}
    </dl>
  );
}

export function CtaBand({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <section className="border-t bg-grid">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-16 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
          <p className="mt-2 max-w-xl text-[14px] text-fg-muted">{body}</p>
        </div>
        <div className="flex shrink-0 gap-2">{children}</div>
      </div>
    </section>
  );
}

export function PublicHero({ eyebrow, title, body, children }: { eyebrow: string; title: string; body: string; children?: React.ReactNode }) {
  return (
    <section className="border-b bg-grid">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="eyebrow">{eyebrow}</div>
        <h1 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tighter sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-fg-muted">{body}</p>
        {children && <div className="mt-8 flex flex-wrap gap-2">{children}</div>}
      </div>
    </section>
  );
}
