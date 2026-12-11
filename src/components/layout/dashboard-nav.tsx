"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export interface NavItem { href: string; label: string; exact?: boolean }

const LINK = "whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] text-fg-muted hover:bg-surface-2 hover:text-fg";

/** Plain links, used as the Suspense fallback while the current path is unknown. */
export function NavLinks({ nav, current }: { nav: NavItem[]; current?: string }) {
  return nav.map((n) => (
    <Link key={n.href} href={n.href} aria-current={current === n.href ? "page" : undefined}
      className={cn(LINK, current === n.href && "bg-surface-2 font-medium text-fg")}>
      {n.label}
    </Link>
  ));
}

/** Highlights the most specific matching link (so /company/campaigns/new doesn't also light up /company/campaigns). */
export function ActiveNavLinks({ nav }: { nav: NavItem[] }) {
  const path = usePathname();
  const active = (n: NavItem) => (n.exact ? path === n.href : path === n.href || path.startsWith(`${n.href}/`));
  const current = nav.filter(active).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return <NavLinks nav={nav} current={current} />;
}
