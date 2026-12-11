import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { brand } from "@/config/brand";
import { AuthCard } from "../auth-card";

export const metadata = { title: "Create an account" };

export default function SignUp() {
  return (
    <AuthCard title="Create your account" description="Choose how you'll use the marketplace. Every company and Scout is verified before going live.">
      <fieldset className="grid gap-2" disabled>
        <legend className="sr-only">Account type</legend>
        {[
          ["company", "I represent a company", "Publish campaigns and meet new customers."],
          ["scout", `I want to be a ${brand.scoutTerm}`, "Introduce people you know and earn rewards."],
        ].map(([v, t, d]) => (
          <label key={v} className="flex gap-2 rounded-md border bg-surface px-3 py-2.5">
            <input type="radio" name="as" value={v} className="mt-1" />
            <span><span className="block text-[13px] font-medium">{t}</span><span className="text-[12px] text-fg-muted">{d}</span></span>
          </label>
        ))}
      </fieldset>
      <Field label="Full name" htmlFor="name"><Input id="name" autoComplete="name" disabled /></Field>
      <Field label="Work email" htmlFor="email"><Input id="email" type="email" autoComplete="email" disabled /></Field>
      <Button variant="primary" className="w-full" disabled>Continue</Button>
      <p className="text-[12.5px] text-fg-muted">Already have an account? <Link href="/sign-in" className="text-fg underline">Sign in</Link></p>
    </AuthCard>
  );
}
