"use server";

import { redirect } from "next/navigation";
import { type ActionResult, invalid } from "@/lib/action-result";
import { clientEnv } from "@/lib/env/client";
import { safeNextPath } from "@/lib/safe-next";
import { logger } from "@/server/logger";
import { createSupabaseServerClient } from "@/server/supabase/server-client";
import {
  emailOnlySchema,
  newPasswordSchema,
  signInSchema,
  signUpSchema,
} from "./schema";

const AFTER_AUTH = "/app/dashboard";

function callbackUrl(next: string): string {
  return `${clientEnv.NEXT_PUBLIC_APP_URL}/auth/callback?next=${encodeURIComponent(next)}`;
}

export async function signUp(input: {
  email: string;
  password: string;
  next?: string;
}): Promise<ActionResult> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const next = safeNextPath(input.next, AFTER_AUTH);
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    ...parsed.data,
    options: { emailRedirectTo: callbackUrl(next) },
  });
  if (error) {
    logger.warn("auth.signup_failed", { code: error.code });
    return {
      success: false,
      error:
        error.code === "weak_password"
          ? "Choose a stronger password."
          : error.status === 429
            ? "Too many attempts. Wait a few minutes and try again."
            : "We couldn't create that account. Try again.",
    };
  }
  // A session means email confirmation is switched off.
  redirect(data.session ? next : "/verify-email");
}

export async function signIn(input: {
  email: string;
  password: string;
  next?: string;
}): Promise<ActionResult> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return {
      success: false,
      error:
        error.code === "email_not_confirmed"
          ? "Verify your email first. Check your inbox for the link."
          : "Invalid email or password",
    };
  }
  redirect(safeNextPath(input.next, AFTER_AUTH));
}

export async function signInWithGoogle(formData: FormData): Promise<void> {
  const next = safeNextPath(String(formData.get("next") ?? ""), AFTER_AUTH);
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callbackUrl(next) },
  });
  if (error || !data.url) {
    logger.error("auth.google_start_failed", { code: error?.code });
    redirect("/auth/error");
  }
  redirect(data.url);
}

export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/** Both of these answer the same way whether or not the address has an account. */
export async function resendVerification(input: {
  email: string;
}): Promise<ActionResult> {
  const parsed = emailOnlySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: { emailRedirectTo: callbackUrl(AFTER_AUTH) },
  });
  if (error) logger.warn("auth.resend_failed", { code: error.code });
  return { success: true };
}

export async function requestPasswordReset(input: {
  email: string;
}): Promise<ActionResult> {
  const parsed = emailOnlySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    { redirectTo: callbackUrl("/reset-password") },
  );
  if (error) logger.warn("auth.reset_failed", { code: error.code });
  return { success: true };
}

export async function updatePassword(input: {
  password: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  const parsed = newPasswordSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });
  if (error) {
    return {
      success: false,
      error:
        error.code === "same_password"
          ? "Choose a password you haven't used before."
          : "We couldn't update your password. Request a new reset link.",
    };
  }
  redirect(AFTER_AUTH);
}
