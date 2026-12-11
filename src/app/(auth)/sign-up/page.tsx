import { Building2, Radar } from "lucide-react";
import Link from "next/link";
import { AuthCard } from "../auth-card";

export const metadata = { title: "Create an account" };

const options = [
  { icon: Building2, title: "I'm hiring", body: "Post bounties, review consented candidates, pay only on successful hires." },
  { icon: Radar, title: "I'm a scout", body: "Introduce people you know to roles that fit. Earn when they're hired." },
];

export default function SignUpPage() {
  return (
    <AuthCard title="Create an account" footer={<>Already have an account? <Link href="/sign-in" className="text-fg underline">Sign in</Link></>}>
      <div className="space-y-2">
        {options.map((o) => (
          <div key={o.title} className="flex gap-3 rounded-lg border bg-surface p-3.5">
            <o.icon className="mt-0.5 size-4 shrink-0 text-accent" />
            <div><div className="text-[13px] font-medium">{o.title}</div><p className="text-[12.5px] text-fg-muted">{o.body}</p></div>
          </div>
        ))}
      </div>
      <p className="text-[12px] text-fg-subtle">Every employer and scout is verified by our team before they can post or submit.</p>
    </AuthCard>
  );
}
