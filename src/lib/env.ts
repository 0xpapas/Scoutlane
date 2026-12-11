import "server-only";
import { z } from "zod";

const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url().optional(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(20).optional(),
  SUPABASE_SECRET_KEY: z.string().min(20).optional(),
  IDENTIFIER_PEPPER: z.string().min(32).optional(),
  PAYMENTS_MODE: z.enum(["simulated"]).default("simulated"),
});

/** Validated server environment. PAYMENTS_MODE only accepts "simulated" until live payments are approved. */
export const env = schema.parse(process.env);

export const supabaseConfigured = Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
