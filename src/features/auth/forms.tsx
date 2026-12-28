"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authPath } from "@/lib/safe-next";
import {
  requestPasswordReset,
  resendVerification,
  signIn,
  signInWithGoogle,
  signUp,
  updatePassword,
} from "./actions";
import { PasswordInput } from "./password-input";
import {
  emailOnlySchema,
  newPasswordSchema,
  signInSchema,
  signUpSchema,
} from "./schema";

function FormError({ message }: { message: string | null }) {
  return message ? (
    <p role="alert" className="text-destructive text-sm">
      {message}
    </p>
  ) : null;
}

export function GoogleButton({ next }: { next?: string }) {
  return (
    <>
      <form action={signInWithGoogle}>
        <input type="hidden" name="next" value={next ?? ""} />
        <Button type="submit" variant="outline" className="w-full">
          Continue with Google
        </Button>
      </form>
      <p className="text-muted-foreground my-4 text-center text-xs">
        or with email
      </p>
    </>
  );
}

export function CredentialsForm({
  mode,
  next,
}: {
  mode: "login" | "signup";
  next?: string;
}) {
  const isLogin = mode === "login";
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof signInSchema>>({
    resolver: zodResolver(isLogin ? signInSchema : signUpSchema),
  });

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={handleSubmit(async (values) => {
        setError(null);
        // On success the action redirects and returns nothing.
        const result = await (isLogin ? signIn : signUp)({ ...values, next });
        if (result && !result.success) setError(result.error);
      })}
    >
      <FormField label="Email" htmlFor="email" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={!!errors.email}
          {...register("email")}
        />
      </FormField>
      <FormField
        label="Password"
        htmlFor="password"
        hint={isLogin ? undefined : "At least 8 characters."}
        error={errors.password?.message}
      >
        <PasswordInput
          id="password"
          autoComplete={isLogin ? "current-password" : "new-password"}
          aria-invalid={!!errors.password}
          {...register("password")}
        />
      </FormField>
      <FormError message={error} />
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Please wait…" : isLogin ? "Log in" : "Create account"}
      </Button>
      {isLogin ? (
        <p className="text-center text-sm">
          <Link href="/forgot-password" className="text-primary-text underline">
            Forgot your password?
          </Link>
        </p>
      ) : (
        <p className="text-muted-foreground text-center text-xs">
          By creating an account you accept the{" "}
          <Link href="/terms" className="underline">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline">
            privacy notice
          </Link>
          .
        </p>
      )}
      <p className="text-muted-foreground text-center text-sm">
        {isLogin ? "New to Codo?" : "Already have an account?"}{" "}
        <Link
          href={authPath(isLogin ? "signup" : "login", next)}
          className="text-primary-text underline"
        >
          {isLogin ? "Create an account" : "Log in"}
        </Link>
      </p>
    </form>
  );
}

/** Asks for an email address and always answers the same way. */
export function EmailOnlyForm({ purpose }: { purpose: "reset" | "verify" }) {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof emailOnlySchema>>({
    resolver: zodResolver(emailOnlySchema),
  });
  const action =
    purpose === "reset" ? requestPasswordReset : resendVerification;

  if (sent) {
    return (
      <p role="status" className="text-center text-sm">
        If that address has an account that needs it, a link is on its way.
      </p>
    );
  }

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={handleSubmit(async (values) => {
        setError(null);
        const result = await action(values);
        if (result.success) setSent(true);
        else setError(result.error);
      })}
    >
      <FormField label="Email" htmlFor="email" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={!!errors.email}
          {...register("email")}
        />
      </FormField>
      <FormError message={error} />
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {purpose === "reset" ? "Send reset link" : "Resend the email"}
      </Button>
    </form>
  );
}

export function NewPasswordForm() {
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof newPasswordSchema>>({
    resolver: zodResolver(newPasswordSchema),
  });

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={handleSubmit(async (values) => {
        setError(null);
        const result = await updatePassword(values);
        if (result && !result.success) setError(result.error);
      })}
    >
      <FormField
        label="New password"
        htmlFor="password"
        error={errors.password?.message}
      >
        <PasswordInput
          id="password"
          autoComplete="new-password"
          aria-invalid={!!errors.password}
          {...register("password")}
        />
      </FormField>
      <FormField
        label="Confirm password"
        htmlFor="confirmPassword"
        error={errors.confirmPassword?.message}
      >
        <PasswordInput
          id="confirmPassword"
          autoComplete="new-password"
          aria-invalid={!!errors.confirmPassword}
          {...register("confirmPassword")}
        />
      </FormField>
      <FormError message={error} />
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        Save password
      </Button>
    </form>
  );
}
