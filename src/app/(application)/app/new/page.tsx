import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { LinkButton } from "@/components/link-button";
import { findExample } from "@/features/examples/data";

export const metadata: Metadata = { title: "New component" };

export default async function NewComponentPage({
  searchParams,
}: PageProps<"/app/new">) {
  const example = findExample((await searchParams).example);
  return (
    <PageContainer>
      <PageHeader title="New component" />
      <EmptyState
        title="Component generation isn't available yet"
        description={
          example
            ? `You picked “${example.title}” (${example.category}). You'll be able to build from it once generation arrives.`
            : "It is being built. You can organise projects in the meantime."
        }
        action={
          <LinkButton href="/app/projects" variant="outline">
            Go to projects
          </LinkButton>
        }
      />
    </PageContainer>
  );
}
