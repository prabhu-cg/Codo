import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { LinkButton } from "@/components/link-button";
import { ComponentList } from "@/features/generation/component-list";
import { listComponents } from "@/features/generation/queries";

export const metadata: Metadata = { title: "Components" };

export default async function ComponentsPage() {
  const components = await listComponents();
  return (
    <PageContainer>
      <PageHeader title="Components" />
      {components.length ? (
        <ComponentList items={components} />
      ) : (
        <EmptyState
          title="No components yet"
          description="Components you generate appear here."
          action={
            <LinkButton href="/app/new" variant="outline">
              New component
            </LinkButton>
          }
        />
      )}
    </PageContainer>
  );
}
