import { MAIN_PATH, STATUS_LABEL, type IntroductionStatus } from "@/lib/domain/introduction-status";
import { cn } from "@/lib/utils";

/** The ten main steps, showing how far an introduction has come. Side states show where it stopped. */
export function ProgressSteps({ status, reached }: { status: IntroductionStatus; reached: string[] }) {
  const furthest = Math.max(...MAIN_PATH.map((s, k) => (reached.includes(s) ? k : -1)));
  const onPath = MAIN_PATH.includes(status);
  return (
    <div>
      <ol className="grid grid-cols-5 gap-1 sm:grid-cols-10" aria-label="Introduction progress">
        {MAIN_PATH.map((s, k) => (
          <li key={s} className="min-w-0">
            <div className={cn("h-1 rounded-full", k <= furthest ? "bg-fg" : "bg-surface-2", k === furthest && !onPath && "bg-warning")} />
            <div className={cn("mt-1.5 truncate text-[11px]", k <= furthest ? "text-fg" : "text-fg-subtle")} title={STATUS_LABEL[s]}>
              {STATUS_LABEL[s]}
            </div>
          </li>
        ))}
      </ol>
      {!onPath && (
        <p className="mt-2 text-[12px] text-warning">Stopped at this step: {STATUS_LABEL[status]}.</p>
      )}
    </div>
  );
}
