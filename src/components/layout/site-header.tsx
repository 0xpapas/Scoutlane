import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme";

const nav = [
  { href: "/bounties", label: "Bounties" },
  { href: "/scout", label: "Scout" },
  { href: "/employer", label: "Employer" },
  { href: "/admin", label: "Admin" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-12 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Primary" className="flex items-center gap-1 overflow-x-auto text-[13px]">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-md px-2 py-1 text-fg-muted hover:bg-surface-2 hover:text-fg">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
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
    <div className="border-b bg-warning-soft px-4 py-1.5 text-center text-[12px] text-warning">
      Development build · all companies, people and amounts are fictional · payments are simulated
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions }: {
  eyebrow?: React.ReactNode; title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-[12px] text-fg-muted">{eyebrow}</div>}
        <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-0.5 max-w-2xl text-[13px] text-fg-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <main className={`mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 ${className}`}>{children}</main>;
}
