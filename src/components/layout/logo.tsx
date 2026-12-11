import Link from "next/link";
import { brand } from "@/config/brand";

/** Working mark: two lanes converging — an introduction joining two paths. Swap freely when the brand is final. */
export function LogoMark({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden>
      <rect x="0.5" y="0.5" width="19" height="19" rx="4.5" className="fill-fg" />
      <path d="M5 14.5 L10 6.5 L15 14.5" fill="none" stroke="var(--bg)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="10" cy="6.5" r="1.6" fill="var(--accent)" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-semibold tracking-tight">
      <LogoMark />
      <span className="text-[14px]">{brand.name}</span>
    </Link>
  );
}
