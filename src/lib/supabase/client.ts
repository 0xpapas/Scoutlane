"use client";
import { createBrowserClient } from "@supabase/ssr";

/** Browser client. Uses only the public key; RLS protects every table. */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
