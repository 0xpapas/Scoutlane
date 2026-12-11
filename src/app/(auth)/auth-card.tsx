import Link from "next/link";
import { Logo } from "@/components/layout/logo";

export function AuthCard({ title, children, footer }: { title: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <main className="flex flex-1 items-start justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-6"><Logo /></div>
        <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
        <div className="mt-4 space-y-4">{children}</div>
        <p className="mt-6 text-[12.5px] text-fg-muted">{footer}</p>
        <p className="mt-6 rounded-md border border-dashed px-3 py-2 text-[12px] text-fg-subtle">
          Authentication is connected in Milestone 2 (needs a Supabase project). <Link href="/bounties" className="underline">Browse the marketplace</Link> meanwhile.
        </p>
      </div>
    </main>
  );
}
