import { Suspense } from "react";
import { ActiveNavLinks, NavLinks, type NavItem } from "./dashboard-nav";

export type { NavItem };

/**
 * Workspace layout: a sidebar on desktop, a scrolling tab row on mobile.
 * `identity` names who the demo is acting as. The active-link highlight reads
 * the URL, so it streams in behind a Suspense boundary (Cache Components).
 */
export function DashboardShell({ title, identity, nav, children }: {
  title: string; identity: React.ReactNode; nav: NavItem[]; children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col lg:flex-row">
      <aside className="border-b lg:w-56 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="hidden px-4 pb-2 pt-5 lg:block">
          <div className="eyebrow">{title}</div>
          <div className="mt-1 text-[12.5px] text-fg-muted">{identity}</div>
        </div>
        <nav aria-label={title} className="flex gap-0.5 overflow-x-auto px-2 py-2 lg:flex-col lg:px-2 lg:py-1">
          <Suspense fallback={<NavLinks nav={nav} />}><ActiveNavLinks nav={nav} /></Suspense>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-8 sm:px-8">{children}</main>
    </div>
  );
}
