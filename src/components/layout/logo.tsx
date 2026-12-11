import Link from "next/link";

/** Scoutline mark: a reticle on a baseline — "spot talent, draw the line to the hire". Working name. */
export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
      <svg viewBox="0 0 20 20" className="size-5" aria-hidden>
        <rect x="0.5" y="0.5" width="19" height="19" rx="4" className="fill-fg" />
        <circle cx="10" cy="9" r="4" fill="none" stroke="var(--bg)" strokeWidth="1.6" />
        <path d="M10 3.5v2M10 12.5v2M4.5 9h2M13.5 9h2" stroke="var(--bg)" strokeWidth="1.6" />
        <path d="M4 16.5h12" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <span className="text-[14px]">Scoutline</span>
    </Link>
  );
}
