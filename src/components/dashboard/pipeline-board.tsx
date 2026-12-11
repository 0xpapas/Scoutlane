import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar, StatusBadge } from "@/components/ui/misc";
import { PIPELINE_COLUMNS, type SubmissionStatus } from "@/lib/domain/submission-status";
import { relativeDays } from "@/lib/utils";
import { NOW } from "@/data/fixtures";

export interface PipelineItem {
  id: string;
  status: SubmissionStatus;
  submittedAt: string;
  duplicateOf?: string;
  candidate: { name: string; title: string; company: string; years: number };
  scout: { name: string; handle: string };
  bounty: { title: string };
}

export function PipelineBoard({ items }: { items: PipelineItem[] }) {
  const closed = items.filter((i) => i.status === "rejected" || i.status === "withdrawn");
  return (
    <div>
      <div className="grid grid-flow-col auto-cols-[minmax(220px,1fr)] gap-3 overflow-x-auto pb-2">
        {PIPELINE_COLUMNS.map((col) => {
          const cards = items.filter((i) => col.statuses.includes(i.status));
          return (
            <section key={col.label} aria-label={col.label} className="rounded-lg border bg-surface-2/50">
              <header className="flex items-center justify-between px-3 py-2 text-[12px] font-medium">
                {col.label}<span className="font-mono text-fg-subtle">{cards.length}</span>
              </header>
              <ul className="space-y-2 px-2 pb-2">
                {cards.map((c) => (
                  <li key={c.id} className="rounded-md border bg-surface p-2.5 text-[12.5px] shadow-xs">
                    <div className="flex items-start gap-2">
                      <Avatar name={c.candidate.name} />
                      <div className="min-w-0">
                        <div className="truncate font-medium">{c.candidate.name}</div>
                        <div className="truncate text-fg-muted">{c.candidate.title} · {c.candidate.years}y</div>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={c.status} />
                      {c.duplicateOf && <Badge tone="warning"><AlertTriangle className="size-3" />Duplicate</Badge>}
                    </div>
                    <div className="mt-2 flex justify-between text-[11.5px] text-fg-subtle">
                      <span>via @{c.scout.handle}</span><span>{relativeDays(c.submittedAt, new Date(NOW))}</span>
                    </div>
                  </li>
                ))}
                {cards.length === 0 && <li className="px-1 py-3 text-center text-[12px] text-fg-subtle">Empty</li>}
              </ul>
            </section>
          );
        })}
      </div>
      {closed.length > 0 && (
        <p className="mt-2 text-[12px] text-fg-subtle">{closed.length} closed (rejected or withdrawn) not shown.</p>
      )}
    </div>
  );
}
