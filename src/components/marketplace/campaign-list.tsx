"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/form";
import { Avatar, EmptyState, Money, VerifiedMark } from "@/components/ui/misc";
import { INDUSTRIES, PERSONAS, type Industry, type Persona } from "@/lib/domain/industries";
import { daysUntil } from "@/lib/utils";
import type { CampaignView } from "@/server/queries";
import { SaveButton } from "./save-button";

type Sort = "reward" | "newest" | "closing";

/** Filterable campaign list. Filtering is client-side: the list is small and already public. */
export function CampaignList({ campaigns, savedIds, hrefBase = "/campaigns" }: {
  campaigns: CampaignView[]; savedIds?: string[]; hrefBase?: string;
}) {
  const [q, setQ] = useState("");
  const [industry, setIndustry] = useState<"" | Industry>("");
  const [persona, setPersona] = useState<"" | Persona>("");
  const [company, setCompany] = useState("");
  const [minReward, setMinReward] = useState(0);
  const [sort, setSort] = useState<Sort>("reward");

  const companies = useMemo(() => [...new Map(campaigns.map((c) => [c.org.id, c.org.name])).entries()], [campaigns]);
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return campaigns
      .filter((c) => !industry || c.targetIndustries.includes(industry))
      .filter((c) => !persona || c.targetPersonas.includes(persona))
      .filter((c) => !company || c.org.id === company)
      .filter((c) => c.scoutMeetingRewardCents >= minReward * 100)
      .filter((c) => !term || [c.title, c.org.name, c.summary, ...c.targetTitles, ...c.targetAccounts.map((a) => a.name)].join(" ").toLowerCase().includes(term))
      .sort((a, b) =>
        sort === "reward" ? b.scoutMeetingRewardCents - a.scoutMeetingRewardCents
          : sort === "newest" ? (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "")
            : a.expiresAt.localeCompare(b.expiresAt));
  }, [campaigns, q, industry, persona, company, minReward, sort]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-6">
        <Input aria-label="Search campaigns" placeholder="Search titles, companies, accounts…" value={q} onChange={(e) => setQ(e.target.value)} className="col-span-2" />
        <Select aria-label="Industry" value={industry} onChange={(e) => setIndustry(e.target.value as Industry | "")}>
          <option value="">All industries</option>
          {Object.entries(INDUSTRIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <Select aria-label="Decision-maker level" value={persona} onChange={(e) => setPersona(e.target.value as Persona | "")}>
          <option value="">Any seniority</option>
          {Object.entries(PERSONAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <Select aria-label="Company" value={company} onChange={(e) => setCompany(e.target.value)}>
          <option value="">All companies</option>
          {companies.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </Select>
        <div className="flex gap-2">
          <Select aria-label="Minimum reward" value={minReward} onChange={(e) => setMinReward(Number(e.target.value))}>
            <option value={0}>Any reward</option>
            <option value={500}>$500+</option>
            <option value={750}>$750+</option>
            <option value={900}>$900+</option>
          </Select>
          <Select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="reward">Highest reward</option>
            <option value="newest">Newest</option>
            <option value="closing">Closing soon</option>
          </Select>
        </div>
      </div>

      <p className="text-[12px] text-fg-subtle" aria-live="polite">{shown.length} of {campaigns.length} campaigns</p>

      {shown.length === 0 ? (
        <EmptyState title="No campaigns match">Try removing a filter.</EmptyState>
      ) : (
        <ul className="divide-y rounded-lg border bg-surface">
          {shown.map((c) => (
            <li key={c.id} className="flex gap-4 px-4 py-4 hover:bg-surface-2/50">
              <Avatar name={c.org.name} className="mt-0.5 size-9 text-[12px]" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[12.5px] text-fg-muted">
                  {c.org.name} <VerifiedMark verified={c.org.verification === "verified"} />
                  <span aria-hidden>·</span>
                  <span>{c.campaignType === "account_list" ? `${c.targetAccounts.length} named accounts` : "Ideal customer profile"}</span>
                </div>
                <Link href={`${hrefBase}/${c.id}`} className="mt-0.5 block text-[14px] font-medium leading-snug hover:underline">
                  {c.title}
                </Link>
                <p className="mt-1 line-clamp-2 text-[13px] text-fg-muted">{c.summary}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {c.targetTitles.slice(0, 3).map((t) => <Badge key={t} tone="outline">{t}</Badge>)}
                  {c.targetTitles.length > 3 && <Badge tone="outline">+{c.targetTitles.length - 3}</Badge>}
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1 text-right">
                <div className="flex items-center gap-1">
                  <Money cents={c.scoutMeetingRewardCents} className="text-[15px] font-medium" />
                  {savedIds && <SaveButton campaignId={c.id} saved={savedIds.includes(c.id)} />}
                </div>
                <div className="text-[11.5px] text-fg-subtle">per qualified meeting</div>
                {c.scoutDealRewardCents && (
                  <div className="text-[12px] text-fg-muted">+ <Money cents={c.scoutDealRewardCents} /> if closed</div>
                )}
                <div className="mt-auto text-[11.5px] text-fg-subtle">
                  {c.capacity.remainingSlots} slots left · closes {daysUntil(c.expiresAt)}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
