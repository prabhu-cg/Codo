import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { LinkButton } from "@/components/link-button";

export const metadata: Metadata = { title: "Components" };

export default function ComponentsPage() {
  return (
    <PageContainer>
      <PageHeader title="Components" />
      <EmptyState
        title="No saved components"
        description="Saving components arrives with generation."
        action={
          <LinkButton href="/examples" variant="outline">
            Explore examples
          </LinkButton>
        }
      />
    </PageContainer>
  );
}
