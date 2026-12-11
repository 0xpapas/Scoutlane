import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { AuthCard } from "../auth-card";

export const metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <AuthCard title="Sign in" footer={<>New to Scoutline? <Link href="/sign-up" className="text-fg underline">Create an account</Link></>}>
      <form className="space-y-3">
        <Field label="Work email" htmlFor="email"><Input id="email" type="email" autoComplete="email" /></Field>
        <Button type="button" variant="primary" className="w-full" disabled>Email me a sign-in link</Button>
      </form>
    </AuthCard>
  );
}
