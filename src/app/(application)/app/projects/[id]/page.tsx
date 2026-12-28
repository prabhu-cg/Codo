import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/link-button";
import { ComponentList } from "@/features/generation/component-list";
import { listComponents } from "@/features/generation/queries";
import { ProjectMenu } from "@/features/projects/project-controls";
import { getProject } from "@/features/projects/queries";

export const metadata: Metadata = { title: "Project" };

export default async function ProjectPage({
  params,
}: PageProps<"/app/projects/[id]">) {
  const project = await getProject((await params).id);
  const components = await listComponents(project.id);
  return (
    <PageContainer>
      <Link
        href="/app/projects"
        className="text-primary-text text-sm underline"
      >
        All projects
      </Link>
      <PageHeader
        title={project.name}
        description={
          project.archivedAt ? (
            <Badge variant="outline">Archived</Badge>
          ) : undefined
        }
        actions={
          <ProjectMenu
            id={project.id}
            name={project.name}
            archived={!!project.archivedAt}
            onDetailPage
          />
        }
      />
      {components.length ? (
        <ComponentList items={components} />
      ) : (
        <EmptyState
          title="No components yet"
          description="Generate one and save it to this project."
          action={
            <LinkButton
              href={`/app/new?project=${project.id}`}
              variant="outline"
            >
              New component
            </LinkButton>
          }
        />
      )}
    </PageContainer>
  );
}
