import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { getProfile } from "@/features/profile/queries";

export const metadata: Metadata = { robots: { index: false } };

export default async function ApplicationLayout({
  children,
}: LayoutProps<"/app">) {
  const profile = await getProfile();
  return (
    <AppShell name={profile.displayName} email={profile.email}>
      {children}
    </AppShell>
  );
}
