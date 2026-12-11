import { cn } from "@/lib/utils";

export function Stat({ label, value, detail, className }: {
  label: string; value: React.ReactNode; detail?: React.ReactNode; className?: string;
}) {
  return (
    <div className={cn("rounded-lg border bg-surface px-4 py-3", className)}>
      <div className="text-[12px] text-fg-muted">{label}</div>
      <div className="mt-1 font-mono text-xl font-medium tabular tracking-tight">{value}</div>
      {detail && <div className="mt-0.5 text-[12px] text-fg-subtle">{detail}</div>}
    </div>
  );
}

export function StatGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-2 gap-3 lg:grid-cols-4", className)}>{children}</div>;
}
