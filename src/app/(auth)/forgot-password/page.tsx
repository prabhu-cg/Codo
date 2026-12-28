import type { Metadata } from "next";
import Link from "next/link";
import { EmailOnlyForm } from "@/features/auth/forms";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="mb-2 text-center text-2xl">Reset your password</h1>
      <p className="text-muted-foreground mb-5 text-center text-sm">
        We&rsquo;ll email you a link to set a new one.
      </p>
      <EmailOnlyForm purpose="reset" />
      <p className="mt-4 text-center text-sm">
        <Link href="/login" className="text-primary-text underline">
          Back to log in
        </Link>
      </p>
    </>
  );
}
