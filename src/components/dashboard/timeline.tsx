import { STATUS_LABEL, type StatusEvent } from "@/lib/domain/submission-status";
import { formatDate } from "@/lib/utils";

export function StatusTimeline({ events }: { events: StatusEvent[] }) {
  return (
    <ol className="relative space-y-2 border-l pl-4 text-[12.5px]">
      {[...events].reverse().map((e, i) => (
        <li key={`${e.to}-${e.at}`} className="relative">
          <span className={`absolute -left-[21px] top-1.5 size-2 rounded-full ring-2 ring-surface ${i === 0 ? "bg-accent" : "bg-border-strong"}`} />
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-medium">{STATUS_LABEL[e.to]}</span>
            <time className="font-mono text-[11.5px] text-fg-subtle" dateTime={e.at}>{formatDate(e.at)}</time>
          </div>
          {e.note && <p className="text-fg-muted">{e.note}</p>}
        </li>
      ))}
    </ol>
  );
}
