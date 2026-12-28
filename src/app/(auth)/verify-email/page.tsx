import type { Metadata } from "next";
import Link from "next/link";
import { EmailOnlyForm } from "@/features/auth/forms";

export const metadata: Metadata = { title: "Verify your email" };

export default function VerifyEmailPage() {
  return (
    <>
      <h1 className="mb-2 text-center text-2xl">Check your email</h1>
      <p className="text-muted-foreground mb-5 text-center text-sm">
        Open the verification link in this browser to finish signing up. Nothing
        arrived? Check spam, or send it again.
      </p>
      <EmailOnlyForm purpose="verify" />
      <p className="mt-4 text-center text-sm">
        <Link href="/login" className="text-primary-text underline">
          Back to log in
        </Link>
      </p>
    </>
  );
}
