import type { HistoryEvent } from "@/data/fixtures";
import { DEAL_LABEL, STATUS_LABEL, type DealStage, type IntroductionStatus } from "@/lib/domain/introduction-status";
import { formatDate } from "@/lib/utils";
import { brand } from "@/config/brand";

const ACTOR: Record<HistoryEvent["actor"], string> = { scout: "Scout", company: "Company", admin: brand.name, system: "Prospect" };

/** Timestamped history of an introduction (both the status and deal tracks). */
export function Timeline({ events }: { events: HistoryEvent[] }) {
  return (
    <ol className="space-y-3">
      {[...events].reverse().map((e, k) => (
        <li key={k} className="grid grid-cols-[12px_1fr] gap-3">
          <span className={`mt-1.5 size-2 rounded-full ${k === 0 ? "bg-fg" : "bg-border-strong"}`} aria-hidden />
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 text-[13px]">
              <span className="font-medium">
                {e.track === "deal" ? DEAL_LABEL[e.to as DealStage] : STATUS_LABEL[e.to as IntroductionStatus]}
              </span>
              <span className="text-[12px] text-fg-subtle">{ACTOR[e.actor]} · {formatDate(e.at)}</span>
            </div>
            {e.note && <p className="mt-0.5 text-[12.5px] text-fg-muted">{e.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
