import type { Metadata } from "next";
import { LinkButton } from "@/components/link-button";

export const metadata: Metadata = {
  title: "Sign-in link problem",
  robots: { index: false },
};

export default function AuthErrorPage() {
  return (
    <main className="bg-surface flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
      <h1 className="text-3xl">That sign-in didn&rsquo;t finish</h1>
      <p className="text-muted-foreground mt-2 max-w-md text-sm">
        The link may have expired, already been used, or been opened in a
        different browser. If you were verifying your email, it may already be
        verified, so try logging in.
      </p>
      <LinkButton href="/login" className="mt-6">
        Go to log in
      </LinkButton>
    </main>
  );
}
