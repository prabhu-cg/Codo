import { z } from "zod";

/**
 * Browser-safe environment variables. Never add a secret here.
 *
 * Supabase values are validated when first used, not at import, so the public
 * site builds and runs without credentials.
 */
const appUrl = z
  .url()
  .default("http://localhost:3000")
  .parse(process.env.NEXT_PUBLIC_APP_URL || undefined);

export const clientEnv = { NEXT_PUBLIC_APP_URL: appUrl };

const supabaseSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
});

export function getSupabaseEnv(): z.infer<typeof supabaseSchema> {
  // Each variable is named literally so Next.js can inline it in the browser.
  const parsed = supabaseSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
  if (!parsed.success) {
    throw new Error(
      `Invalid client environment variables:\n${z.prettifyError(parsed.error)}`,
    );
  }
  return parsed.data;
}
