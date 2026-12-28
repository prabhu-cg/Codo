import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { LinkButton } from "@/components/link-button";

export const metadata: Metadata = { title: "Workspaces" };

export default function WorkspacesPage() {
  return (
    <PageContainer>
      <PageHeader title="Workspaces" />
      <EmptyState
        title="Workspaces are planned"
        description="Team workspaces are part of the planned Studio plan."
        action={
          <LinkButton href="/pricing" variant="outline">
            See planned plans
          </LinkButton>
        }
      />
    </PageContainer>
  );
}
