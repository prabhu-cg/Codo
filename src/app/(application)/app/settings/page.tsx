import type { Metadata } from "next";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { LinkButton } from "@/components/link-button";
import { ProfileForm } from "@/features/profile/profile-form";
import { getProfile } from "@/features/profile/queries";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const profile = await getProfile();
  return (
    <PageContainer className="max-w-xl">
      <PageHeader title="Settings" description={profile.email} />
      <div className="bg-card rounded-card border p-5">
        <ProfileForm
          defaults={{
            displayName: profile.displayName,
            primaryUse: profile.primaryUse ?? "",
            experience: profile.experience ?? "",
            aiMode: profile.aiMode ?? "",
          }}
        />
      </div>
      <LinkButton href="/reset-password" variant="outline">
        Change password
      </LinkButton>
    </PageContainer>
  );
}
