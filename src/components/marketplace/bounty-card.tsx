import Link from "next/link";
import { Money, VerifiedMark } from "@/components/ui/misc";
import { INDUSTRIES } from "@/lib/domain/industries";
import { cn, daysUntil } from "@/lib/utils";
import type { CampaignView } from "@/server/queries";
import { SaveButton } from "./save-button";

/** Muted, deterministic colors for company initials (no uploaded logos yet). */
const AVATAR_COLORS = [
  "oklch(0.45 0.12 265)", "oklch(0.48 0.1 200)", "oklch(0.47 0.11 155)",
  "oklch(0.5 0.12 40)", "oklch(0.45 0.13 320)", "oklch(0.42 0.03 260)",
];

export function CompanyAvatar({ name, className }: { name: string; className?: string }) {
  const hash = [...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  return (
    <span
      aria-hidden
      className={cn("inline-flex size-12 shrink-0 items-center justify-center rounded-xl text-[18px] font-semibold text-white", className)}
      style={{ background: AVATAR_COLORS[hash % AVATAR_COLORS.length] }}
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

function StatusPill({ c }: { c: CampaignView }) {
  const [label, cls] = c.accepting
    ? ["Active", "bg-success-soft text-success"]
    : c.status === "paused"
      ? ["Paused", "bg-warning-soft text-warning"]
      : c.capacity.full
        ? ["Full", "bg-surface-2 text-fg-muted"]
        : ["Closed", "bg-surface-2 text-fg-muted"];
  return <span className={cn("rounded-full px-3 py-1 text-[12.5px] font-medium", cls)}>{label}</span>;
}

/** One marketplace listing. The whole card links to the bounty; the save button sits above the link. */
export function BountyCard({ c, saved, href }: { c: CampaignView; saved?: boolean; href: string }) {
  return (
    <article className="group relative rounded-2xl border bg-surface p-6 transition-colors hover:border-border-strong">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <CompanyAvatar name={c.org.name} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[16px] font-semibold">
              <span className="truncate">{c.org.name}</span>
              <VerifiedMark verified={c.org.verification === "verified"} />
            </div>
            <span className="mt-1 inline-block rounded-full bg-info-soft px-2.5 py-0.5 text-[12.5px] font-medium text-info">
              {INDUSTRIES[c.org.industry]}
            </span>
          </div>
        </div>
        <div className="relative z-10 flex items-center gap-1">
          {saved !== undefined && <SaveButton campaignId={c.id} saved={saved} />}
          <StatusPill c={c} />
        </div>
      </div>

      <h3 className="mt-5 text-[19px] font-semibold leading-snug tracking-tight">
        <Link href={href} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none">
          {c.title}
        </Link>
      </h3>
      <p className="mt-2 text-[14.5px] leading-relaxed text-fg-muted">{c.summary}</p>

      <div className="mt-4 text-[13px] text-fg-muted">Target industries</div>
      <ul className="mt-2 flex flex-wrap gap-2">
        {c.targetIndustries.map((x) => (
          <li key={x} className="rounded-full bg-progress-soft px-2.5 py-0.5 text-[12.5px] font-medium text-progress">{INDUSTRIES[x]}</li>
        ))}
      </ul>

      <dl className="mt-5 grid grid-cols-2 gap-4 border-t pt-4 text-[13px] sm:grid-cols-4">
        <div>
          <dt className="text-fg-subtle">You earn per meeting</dt>
          <dd className="mt-0.5"><Money cents={c.scoutMeetingRewardCents} className="font-sans text-[16px] font-semibold text-fg" /></dd>
        </div>
        <div>
          <dt className="text-fg-subtle">If the deal closes</dt>
          <dd className="mt-0.5">{c.scoutDealRewardCents ? <Money cents={c.scoutDealRewardCents} className="font-sans text-[16px] font-semibold" /> : <span className="text-fg-subtle">—</span>}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-fg-subtle">Decision-makers</dt>
          <dd className="mt-0.5 truncate">{c.targetTitles.slice(0, 2).join(", ")}{c.targetTitles.length > 2 ? ` +${c.targetTitles.length - 2}` : ""}</dd>
        </div>
        <div>
          <dt className="text-fg-subtle">Availability</dt>
          <dd className="mt-0.5">{c.capacity.remainingSlots} {c.capacity.remainingSlots === 1 ? "slot" : "slots"} · closes {daysUntil(c.expiresAt)}</dd>
        </div>
      </dl>
    </article>
  );
}
