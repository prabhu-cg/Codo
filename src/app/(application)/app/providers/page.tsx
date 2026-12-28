import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { LinkButton } from "@/components/link-button";

export const metadata: Metadata = { title: "Providers" };

export default function ProvidersPage() {
  return (
    <PageContainer>
      <PageHeader title="Providers" />
      <EmptyState
        title="No provider connected"
        description="Connecting your own AI key is not available yet."
        action={
          <LinkButton href="/features" variant="outline">
            See feature status
          </LinkButton>
        }
      />
    </PageContainer>
  );
}
