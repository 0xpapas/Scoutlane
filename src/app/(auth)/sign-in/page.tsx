import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { brand } from "@/config/brand";
import { AuthCard } from "../auth-card";

export const metadata = { title: "Sign in" };

export default function SignIn() {
  return (
    <AuthCard title={`Sign in to ${brand.name}`} description="Use your work email. We'll send you a sign-in link.">
      <Field label="Work email" htmlFor="email"><Input id="email" type="email" autoComplete="email" disabled /></Field>
      <Button variant="primary" className="w-full" disabled>Email me a sign-in link</Button>
      <p className="text-[12.5px] text-fg-muted">New here? <Link href="/sign-up" className="text-fg underline">Create an account</Link></p>
    </AuthCard>
  );
}
