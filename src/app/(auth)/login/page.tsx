import type { Metadata } from "next";
import { CredentialsForm, GoogleButton } from "@/features/auth/forms";
import { safeNextPath } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next: raw } = await searchParams;
  const next =
    typeof raw === "string" ? safeNextPath(raw, "") || undefined : undefined;
  return (
    <>
      <h1 className="mb-5 text-center text-2xl">Log in</h1>
      <GoogleButton next={next} />
      <CredentialsForm mode="login" next={next} />
    </>
  );
}
