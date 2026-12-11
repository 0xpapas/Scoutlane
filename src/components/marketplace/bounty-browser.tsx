"use client";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/ui/misc";
import { brand } from "@/config/brand";
import { INDUSTRIES, PERSONAS, type Industry } from "@/lib/domain/industries";
import { cn } from "@/lib/utils";
import type { CampaignView } from "@/server/queries";
import { BountyCard } from "./bounty-card";

type Sort = "reward" | "newest" | "closing";

/**
 * Search, industry chips and the list of bounty cards. Filtering runs in the
 * browser: the list is small and already public.
 */
export function BountyBrowser({ campaigns, savedIds, title = `Explore ${brand.listingTermPlural}`, note, hrefBase = "/campaigns", autoFocus }: {
  campaigns: CampaignView[]; savedIds?: string[]; title?: string; note?: string; hrefBase?: string; autoFocus?: boolean;
}) {
  const [q, setQ] = useState("");
  const [industry, setIndustry] = useState<Industry | "">("");
  const [sort, setSort] = useState<Sort>("reward");

  // Chips: the target industries that actually appear, most common first.
  const chips = useMemo(() => {
    const n = new Map<Industry, number>();
    for (const c of campaigns) for (const i of c.targetIndustries) n.set(i, (n.get(i) ?? 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k).slice(0, 7);
  }, [campaigns]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return campaigns
      .filter((c) => !industry || c.targetIndustries.includes(industry))
      .filter((c) => !term || [
        c.title, c.summary, c.org.name, INDUSTRIES[c.org.industry],
        ...c.targetIndustries.map((x) => INDUSTRIES[x]), ...c.targetPersonas.map((x) => PERSONAS[x]),
        ...c.targetTitles, ...c.targetAccounts.map((a) => a.name),
      ].join(" ").toLowerCase().includes(term))
      .sort((a, b) =>
        sort === "reward" ? b.scoutMeetingRewardCents - a.scoutMeetingRewardCents
          : sort === "newest" ? (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "")
            : a.expiresAt.localeCompare(b.expiresAt));
  }, [campaigns, q, industry, sort]);

  const chip = (active: boolean) => cn(
    "shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1 text-[13.5px] transition-colors",
    active ? "border-transparent bg-fg/[0.07] font-medium text-fg" : "text-fg-muted hover:border-border-strong hover:text-fg",
  );

  return (
    <div>
      <label className="flex h-14 items-center gap-3 rounded-2xl bg-surface-2 px-5 ring-1 ring-transparent transition focus-within:bg-surface focus-within:ring-border-strong">
        <Search className="size-5 shrink-0 text-fg-muted" aria-hidden />
        <span className="sr-only">Search {brand.listingTermPlural}</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          autoFocus={autoFocus}
          placeholder="Search companies, industries or decision-makers…"
          className="h-full w-full bg-transparent text-[15.5px] outline-none placeholder:text-fg-muted"
        />
      </label>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by target industry">
        <button type="button" className={chip(!industry)} aria-pressed={!industry} onClick={() => setIndustry("")}>
          All {brand.listingTermPlural}
        </button>
        {chips.map((k) => (
          <button key={k} type="button" className={cn(chip(industry === k), "whitespace-nowrap")} aria-pressed={industry === k} onClick={() => setIndustry(industry === k ? "" : k)}>
            {INDUSTRIES[k]}
          </button>
        ))}
      </div>

      <div className="mt-10 flex items-end justify-between gap-4">
        <h2 className="text-[26px] font-semibold tracking-tight">{title}</h2>
        <div className="flex items-center gap-3 text-[14px] text-fg-muted">
          {note && <span className="hidden sm:inline">{note}</span>}
          <label className="flex items-center gap-1.5">
            <span className="sr-only">Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-md bg-transparent py-1 text-[14px] text-fg-muted outline-none hover:text-fg">
              <option value="reward">Highest reward</option>
              <option value="newest">Newest</option>
              <option value="closing">Closing soon</option>
            </select>
          </label>
        </div>
      </div>

      <p className="mt-1 text-[13px] text-fg-subtle" aria-live="polite">{shown.length} of {campaigns.length} {brand.listingTermPlural}</p>

      <div className="mt-5 space-y-4">
        {shown.map((c) => <BountyCard key={c.id} c={c} href={`${hrefBase}/${c.id}`} saved={savedIds ? savedIds.includes(c.id) : undefined} />)}
        {shown.length === 0 && (
          <EmptyState title={`No ${brand.listingTermPlural} match`}>Try a different search or industry.</EmptyState>
        )}
      </div>
    </div>
  );
}
