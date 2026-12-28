import "server-only";
import { z } from "zod";

/** Server-only variables, validated when first used. */
const serverEnvSchema = z.object({
  DATABASE_URL: z.url(),
  DIRECT_URL: z.url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
});

export function getServerEnv(): z.infer<typeof serverEnvSchema> {
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(
      `Invalid server environment variables:\n${z.prettifyError(parsed.error)}`,
    );
  }
  return parsed.data;
}

/** Contact-form delivery. Returns null when not configured. */
export function getEmailEnv(): {
  apiKey: string;
  from: string;
  to: string;
} | null {
  const { RESEND_API_KEY, RESEND_FROM_EMAIL, CONTACT_NOTIFICATION_EMAIL } =
    process.env;
  if (!RESEND_API_KEY || !RESEND_FROM_EMAIL || !CONTACT_NOTIFICATION_EMAIL) {
    return null;
  }
  return {
    apiKey: RESEND_API_KEY,
    from: RESEND_FROM_EMAIL,
    to: CONTACT_NOTIFICATION_EMAIL,
  };
}
