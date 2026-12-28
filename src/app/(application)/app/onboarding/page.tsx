import type { Metadata } from "next";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { skipOnboarding } from "@/features/profile/actions";
import { ProfileForm } from "@/features/profile/profile-form";
import { getProfile } from "@/features/profile/queries";

export const metadata: Metadata = { title: "Welcome" };

export default async function OnboardingPage() {
  const profile = await getProfile();
  return (
    <PageContainer className="max-w-xl">
      <PageHeader
        title="A few quick questions"
        description="They help us shape Codo. Only your name is needed, and no API key is required."
      />
      <div className="bg-card rounded-card border p-5">
        <ProfileForm
          next="/app/dashboard"
          defaults={{
            displayName: profile.displayName,
            primaryUse: profile.primaryUse ?? "",
            experience: profile.experience ?? "",
            aiMode: profile.aiMode ?? "",
          }}
        />
        <form action={skipOnboarding} className="mt-2">
          <Button type="submit" variant="ghost">
            Skip for now
          </Button>
        </form>
      </div>
    </PageContainer>
  );
}
