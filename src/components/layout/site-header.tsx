import { Menu } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { brand } from "@/config/brand";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme";

const nav = [
  { href: "/campaigns", label: `Explore ${brand.listingTermPlural}` },
  { href: "/for-companies", label: "For companies" },
  { href: "/how-it-works", label: "How it works" },
];

/** Until sign-in exists, these open each workspace as a fictional demo user. */
const workspaces = [
  { href: "/scout", label: brand.scoutTerm },
  { href: "/company", label: "Company" },
  { href: "/admin", label: "Admin" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Primary" className="ml-auto hidden items-center gap-1 text-[14px] md:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-md px-3 py-1.5 text-fg-muted transition-colors hover:text-fg">
              {n.label}
            </Link>
          ))}
          <Link href="/sign-in" className="rounded-md px-3 py-1.5 text-fg-muted transition-colors hover:text-fg">Sign in</Link>
        </nav>
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <ButtonLink href="/sign-up" variant="primary" size="sm" className="h-8 rounded-full px-4">Get started</ButtonLink>
          <details className="group relative md:hidden">
            <summary className="flex size-8 cursor-pointer list-none items-center justify-center rounded-md text-fg-muted hover:bg-surface-2 hover:text-fg [&::-webkit-details-marker]:hidden">
              <Menu className="size-4" aria-hidden />
              <span className="sr-only">Menu</span>
            </summary>
            <div className="absolute right-0 mt-2 w-52 rounded-lg border bg-surface p-1 shadow-lg">
              {[...nav, { href: "/sign-in", label: "Sign in" }].map((n) => (
                <Link key={n.href} href={n.href} className="block rounded-md px-3 py-2 text-[14px] hover:bg-surface-2">{n.label}</Link>
              ))}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

/** Dev-only strip: says the data is fictional and opens each demo workspace. */
export function DemoBanner() {
  return (
    <div className="border-b bg-surface-2 px-4 py-1.5 text-center text-[12px] text-fg-muted">
      Demo build · fictional data · simulated payments
      <span className="mx-2 text-fg-subtle">|</span>
      Open a workspace:{" "}
      {workspaces.map((w, i) => (
        <span key={w.href}>
          {i > 0 && <span className="text-fg-subtle"> · </span>}
          <Link href={w.href} className="font-medium text-fg underline-offset-2 hover:underline">{w.label}</Link>
        </span>
      ))}
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-[12px] text-fg-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <span>{brand.legalName} · {brand.tagline}</span>
        <nav className="flex flex-wrap items-center gap-4" aria-label="Footer">
          <Link href="/how-it-works" className="hover:text-fg">How it works</Link>
          <Link href="/pricing" className="hover:text-fg">Pricing</Link>
          <Link href="/for-scouts" className="hover:text-fg">For {brand.scoutTermPlural}</Link>
          <span>Privacy</span>
          <span>Prospect data requests</span>
          <ThemeToggle />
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
