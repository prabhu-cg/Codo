import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { findExample } from "@/features/examples/data";
import { ComponentList } from "@/features/generation/component-list";
import { NewComponent } from "@/features/generation/new-component";
import { getNewComponentContext } from "@/features/generation/new-component-context";
import { MAX_PROMPT } from "@/features/generation/prompt";
import { listComponents } from "@/features/generation/queries";
import { NewProjectButton } from "@/features/projects/project-controls";

export const metadata: Metadata = { title: "Components" };

export default async function ComponentsPage({
  searchParams,
}: PageProps<"/app/components">) {
  const params = await searchParams;
  const [components, context] = await Promise.all([
    listComponents(),
    getNewComponentContext(),
  ]);
  const example = findExample(params.example);
  // Carried over from the home page's prompt bar through sign-up.
  const typed =
    typeof params.prompt === "string" ? params.prompt.slice(0, MAX_PROMPT) : "";

  return (
    <PageContainer>
      <PageHeader
        title="Components"
        actions={
          <NewComponent
            {...context}
            defaultOpen={params.new === "1"}
            projectId={
              context.projects.find((p) => p.id === params.project)?.id
            }
            initialPrompt={
              typed ||
              (example
                ? `A ${example.title.toLowerCase()}: ${example.description}`
                : "")
            }
          />
        }
      />
      {components.length ? (
        <ComponentList items={components} />
      ) : (
        <EmptyState
          title="No components yet"
          description={
            context.projects.length
              ? "Components you generate appear here."
              : "Components belong to a project. Create one to get started."
          }
          action={context.projects.length ? undefined : <NewProjectButton />}
        />
      )}
    </PageContainer>
  );
}
