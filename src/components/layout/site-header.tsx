import { Menu } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { brand } from "@/config/brand";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme";

const nav = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/for-companies", label: "For companies" },
  { href: "/for-scouts", label: `For ${brand.scoutTermPlural}` },
  { href: "/campaigns", label: "Campaigns" },
  { href: "/pricing", label: "Pricing" },
];

/** Until sign-in exists, these open each workspace as a fictional demo user. */
const workspaces = [
  { href: "/scout", label: `${brand.scoutTerm} workspace` },
  { href: "/company", label: "Company workspace" },
  { href: "/admin", label: "Admin console" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b bg-bg/75 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-8 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Primary" className="hidden items-center gap-0.5 text-[13px] lg:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-md px-2.5 py-1 text-fg-muted transition-colors hover:text-fg">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <details className="group relative">
            <summary className="flex h-7 cursor-pointer list-none items-center gap-1 rounded-md px-2 text-[13px] text-fg-muted hover:bg-surface-2 hover:text-fg [&::-webkit-details-marker]:hidden">
              <Menu className="size-4 lg:hidden" aria-hidden />
              <span className="hidden lg:inline">Demo workspaces</span>
              <span className="sr-only lg:hidden">Menu</span>
            </summary>
            <div className="absolute right-0 mt-1 w-56 rounded-lg border bg-surface p-1 shadow-lg">
              <div className="lg:hidden">
                {nav.map((n) => (
                  <Link key={n.href} href={n.href} className="block rounded-md px-2.5 py-1.5 text-[13px] hover:bg-surface-2">{n.label}</Link>
                ))}
                <div className="my-1 border-t" />
              </div>
              <div className="px-2.5 pb-1 pt-1.5 text-[11px] uppercase tracking-wide text-fg-subtle">Demo workspaces</div>
              {workspaces.map((n) => (
                <Link key={n.href} href={n.href} className="block rounded-md px-2.5 py-1.5 text-[13px] hover:bg-surface-2">{n.label}</Link>
              ))}
            </div>
          </details>
          <ThemeToggle />
          <ButtonLink href="/sign-in" variant="ghost" size="sm" className="hidden sm:inline-flex">Sign in</ButtonLink>
          <ButtonLink href="/sign-up" variant="primary" size="sm">Get started</ButtonLink>
        </div>
      </div>
    </header>
  );
}

export function DemoBanner() {
  return (
    <div className="border-b px-4 py-1.5 text-center font-mono text-[11px] uppercase tracking-wider text-fg-subtle">
      <span className="mr-2 inline-block size-1.5 rounded-full bg-fg-muted align-middle" aria-hidden />
      Demo build · fictional data · simulated payments
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-[12px] text-fg-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <span>{brand.legalName} · {brand.tagline}</span>
        <nav className="flex flex-wrap gap-4" aria-label="Footer">
          <Link href="/how-it-works" className="hover:text-fg">How it works</Link>
          <Link href="/pricing" className="hover:text-fg">Pricing</Link>
          <span>Privacy</span>
          <span>Prospect data requests</span>
        </nav>
      </div>
    </footer>
  );
}

export function PageHeader({ eyebrow, title, description, actions }: {
  eyebrow?: React.ReactNode; title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1.5 text-[12px] text-fg-muted">{eyebrow}</div>}
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-0.5 max-w-2xl text-[13px] text-fg-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <main className={`mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 ${className}`}>{children}</main>;
}
