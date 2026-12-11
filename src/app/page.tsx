import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { BountyBrowser } from "@/components/marketplace/bounty-browser";
import { Skeleton } from "@/components/ui/misc";
import { brand } from "@/config/brand";
import { listActiveCampaigns } from "@/server/queries";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-20 sm:px-6">
      <section className="mx-auto max-w-4xl pb-12 pt-16 text-center sm:pt-24">
        <span className="inline-block rounded-full bg-success-soft px-3.5 py-1 text-[13.5px] font-medium text-success">
          The warm introduction marketplace
        </span>
        <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-[52px] sm:leading-[1.08]">Good connections. Real rewards.</h1>
        <p className="mx-auto mt-5 max-w-2xl text-[17px] leading-relaxed text-fg-muted">
          Discover companies looking for introductions. Connect them with the right people and get rewarded when the meeting happens.
        </p>
      </section>

      <Suspense fallback={<div className="space-y-4"><Skeleton className="h-14 rounded-2xl" /><Skeleton className="h-64 rounded-2xl" /><Skeleton className="h-64 rounded-2xl" /></div>}>
        <Marketplace />
      </Suspense>

      <section className="mt-20 grid gap-8 border-t pt-10 sm:grid-cols-3" aria-label="How it works">
        {[
          ["Find a fit", `Browse ${brand.listingTermPlural} and pick one where you genuinely know a decision-maker.`],
          ["Both sides opt in", "The company approves, then the person you're introducing confirms. Nobody's details are shared before that."],
          ["Get rewarded", "You're paid once the meeting happens and is verified. Some companies add a bonus if the deal closes."],
        ].map(([t, b], i) => (
          <div key={t}>
            <div className="font-mono text-[12px] text-fg-subtle">0{i + 1}</div>
            <h3 className="mt-2 text-[15px] font-semibold">{t}</h3>
            <p className="mt-1 text-[14px] leading-relaxed text-fg-muted">{b}</p>
          </div>
        ))}
        <div className="sm:col-span-3">
          <Link href="/how-it-works" className="inline-flex items-center gap-1 text-[14px] font-medium text-fg-muted hover:text-fg">
            How it works <ArrowRight className="size-4" />
          </Link>
          <span className="mx-3 text-fg-subtle">·</span>
          <Link href="/for-companies" className="inline-flex items-center gap-1 text-[14px] font-medium text-fg-muted hover:text-fg">
            Post a {brand.listingTerm} for your company <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}

async function Marketplace() {
  return <BountyBrowser campaigns={await listActiveCampaigns()} note="Example listings" />;
}
