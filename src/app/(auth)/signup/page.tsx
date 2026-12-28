import type { Metadata } from "next";
import { CredentialsForm, GoogleButton } from "@/features/auth/forms";
import { safeNextPath } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Create your account" };

export default async function SignUpPage({
  searchParams,
}: PageProps<"/signup">) {
  const { next: raw } = await searchParams;
  const next =
    typeof raw === "string" ? safeNextPath(raw, "") || undefined : undefined;
  return (
    <>
      <h1 className="mb-5 text-center text-2xl">Create your account</h1>
      <GoogleButton next={next} />
      <CredentialsForm mode="signup" next={next} />
    </>
  );
}
