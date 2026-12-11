import Link from "next/link";
import { brand, wordmark } from "@/config/brand";

/** Working mark: three connected nodes, an introduction joining two people. Swap freely when the brand is final. */
export function LogoMark({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <circle cx="5" cy="7" r="2.6" />
      <circle cx="19" cy="7" r="2.6" />
      <circle cx="12" cy="17.5" r="2.6" />
      <path d="M7.4 8.6 10.4 15.4M16.6 8.6l-3 6.8M7.6 7h8.8" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 text-fg" aria-label={`${brand.name} home`}>
      <LogoMark className="size-[22px]" />
      <span className="text-[19px] font-semibold tracking-tight">{wordmark}</span>
    </Link>
  );
}
