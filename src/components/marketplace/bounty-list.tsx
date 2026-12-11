"use client";
import { Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/form";
import { Money, VerifiedMark } from "@/components/ui/misc";
import { SECTOR_LABEL, SECTORS, SENIORITY, SENIORITY_LABEL, WORK_MODE_LABEL, WORK_MODES } from "@/lib/domain/sectors";
import { NOW } from "@/data/fixtures";
import type { BountyWithOrg } from "@/server/queries";

type Sort = "reward" | "newest" | "closing";

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export function BountyList({ bounties }: { bounties: BountyWithOrg[] }) {
  const [q, setQ] = useState("");
  const [sector, setSector] = useState("");
  const [seniority, setSeniority] = useState("");
  const [mode, setMode] = useState("");
  const [minReward, setMinReward] = useState("");
  const [sort, setSort] = useState<Sort>("reward");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const min = Number(minReward) * 100 || 0;
    return bounties
      .filter((b) =>
        (!needle || [b.title, b.org.name, ...b.skills].join(" ").toLowerCase().includes(needle)) &&
        (!sector || b.sector === sector) &&
        (!seniority || b.seniority === seniority) &&
        (!mode || b.workMode === mode) &&
        b.scoutRewardCents >= min,
      )
      .sort((a, b) =>
        sort === "reward" ? b.scoutRewardCents - a.scoutRewardCents
        : sort === "newest" ? Date.parse(b.publishedAt) - Date.parse(a.publishedAt)
        : Date.parse(a.closesAt) - Date.parse(b.closesAt),
      );
  }, [bounties, q, sector, seniority, mode, minReward, sort]);

  const reset = () => { setQ(""); setSector(""); setSeniority(""); setMode(""); setMinReward(""); };

  return (
    <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
      <aside aria-label="Filters" className="space-y-4 lg:sticky lg:top-16 lg:self-start">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2 size-4 text-fg-subtle" aria-hidden />
          <Input aria-label="Search bounties" placeholder="Role, company, skill" value={q} onChange={(e) => setQ(e.target.value)} className="pl-8" />
        </div>
        <fieldset className="space-y-1">
          <legend className="mb-1 text-[11.5px] font-medium uppercase tracking-wide text-fg-subtle">Sector</legend>
          {[["", "All sectors"] as const, ...SECTORS.map((s) => [s, SECTOR_LABEL[s]] as const)].map(([v, label]) => (
            <label key={v} className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1 text-[13px] hover:bg-surface-2 has-[:checked]:bg-surface-2 has-[:checked]:font-medium">
              <span className="flex items-center gap-2">
                <input type="radio" name="sector" value={v} checked={sector === v} onChange={() => setSector(v)} className="accent-[var(--accent)]" />
                {label}
              </span>
              <span className="font-mono text-[11px] text-fg-subtle">{v ? bounties.filter((b) => b.sector === v).length : bounties.length}</span>
            </label>
          ))}
        </fieldset>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
          <Select aria-label="Seniority" value={seniority} onChange={(e) => setSeniority(e.target.value)}>
            <option value="">Any seniority</option>
            {SENIORITY.map((s) => <option key={s} value={s}>{SENIORITY_LABEL[s]}</option>)}
          </Select>
          <Select aria-label="Work mode" value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="">Any location</option>
            {WORK_MODES.map((m) => <option key={m} value={m}>{WORK_MODE_LABEL[m]}</option>)}
          </Select>
          <Input aria-label="Minimum scout reward in dollars" type="number" min={0} step={1000} placeholder="Min reward ($)" value={minReward} onChange={(e) => setMinReward(e.target.value)} />
        </div>
      </aside>

      <section aria-label="Bounties" className="min-w-0">
        <div className="mb-2 flex items-center justify-between gap-3 text-[12.5px] text-fg-muted">
          <span aria-live="polite"><span className="font-mono text-fg">{rows.length}</span> open bounties</span>
          <label className="flex items-center gap-2">
            Sort
            <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-7 w-auto">
              <option value="reward">Highest reward</option>
              <option value="newest">Newest</option>
              <option value="closing">Closing soon</option>
            </Select>
          </label>
        </div>

        {rows.length === 0 ? (
          <div className="rounded-lg border border-dashed p-10 text-center text-[13px] text-fg-muted">
            No bounties match these filters. <button onClick={reset} className="text-accent underline-offset-2 hover:underline">Clear filters</button>
          </div>
        ) : (
          <ul className="divide-y overflow-hidden rounded-lg border bg-surface">
            {rows.map((b) => {
              const closes = daysBetween(NOW, b.closesAt);
              return (
                <li key={b.id}>
                  <Link href={`/bounties/${b.id}`} className="group grid gap-x-6 gap-y-2 px-4 py-3.5 hover:bg-surface-2/60 sm:grid-cols-[1fr_auto]">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[12.5px] text-fg-muted">
                        <span className="font-medium text-fg">{b.org.name}</span>
                        <VerifiedMark verified={b.org.verification === "verified"} />
                        <span aria-hidden>·</span>
                        <span>{SECTOR_LABEL[b.sector]}</span>
                      </div>
                      <h3 className="mt-0.5 truncate text-[14px] font-medium group-hover:underline group-hover:underline-offset-2">{b.title}</h3>
                      <p className="mt-0.5 line-clamp-1 text-[12.5px] text-fg-muted">{b.summary}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <Badge tone="outline">{SENIORITY_LABEL[b.seniority]}</Badge>
                        <Badge tone="outline">{WORK_MODE_LABEL[b.workMode]} · {b.locations[0]}</Badge>
                        {b.skills.slice(0, 3).map((s) => <Badge key={s}>{s}</Badge>)}
                      </div>
                    </div>
                    <div className="flex items-end justify-between gap-4 sm:flex-col sm:items-end sm:justify-start sm:text-right">
                      <div>
                        <div className="text-[11px] uppercase tracking-wide text-fg-subtle">Scout reward</div>
                        <Money cents={b.scoutRewardCents} className="text-[17px] font-medium text-accent" />
                      </div>
                      <div className="font-mono text-[11.5px] text-fg-subtle tabular">
                        {b.submissionsCount} subs · {closes <= 14 ? <span className="text-warning">{closes}d left</span> : `${closes}d left`}
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
