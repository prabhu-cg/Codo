import type { Metadata } from "next";
import { LinkButton } from "@/components/link-button";
import { NewPasswordForm } from "@/features/auth/forms";
import { getUser } from "@/features/auth/queries";

export const metadata: Metadata = { title: "Set a new password" };

export default async function ResetPasswordPage() {
  const user = await getUser();
  return (
    <>
      <h1 className="mb-5 text-center text-2xl">Set a new password</h1>
      {user ? (
        <NewPasswordForm />
      ) : (
        <div className="space-y-4 text-center">
          <p className="text-muted-foreground text-sm">
            This link has expired or was opened in a different browser.
          </p>
          <LinkButton href="/forgot-password">Request a new link</LinkButton>
        </div>
      )}
    </>
  );
}
