import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { Badge } from "@/components/ui/badge";
import { ComponentList } from "@/features/generation/component-list";
import { NewComponent } from "@/features/generation/new-component";
import { getNewComponentContext } from "@/features/generation/new-component-context";
import { listComponents } from "@/features/generation/queries";
import { ProjectMenu } from "@/features/projects/project-controls";
import { ProjectIcon } from "@/features/projects/project-icon";
import { getProject } from "@/features/projects/queries";

export const metadata: Metadata = { title: "Project" };

export default async function ProjectPage({
  params,
}: PageProps<"/app/projects/[id]">) {
  const project = await getProject((await params).id);
  const [components, context] = await Promise.all([
    listComponents(project.id),
    getNewComponentContext(),
  ]);
  return (
    <PageContainer>
      <Link
        href="/app/projects"
        className="text-primary-text text-sm underline"
      >
        All projects
      </Link>
      <PageHeader
        icon={<ProjectIcon color={project.color} />}
        title={project.name}
        description={
          project.archivedAt ? (
            <Badge variant="outline">Archived</Badge>
          ) : (
            (project.description ?? undefined)
          )
        }
        actions={
          <>
            {project.archivedAt ? null : (
              <NewComponent {...context} projectId={project.id} />
            )}
            <ProjectMenu
              id={project.id}
              name={project.name}
              description={project.description ?? ""}
              color={project.color}
              archived={!!project.archivedAt}
              onDetailPage
            />
          </>
        }
      />
      {components.length ? (
        <ComponentList items={components} showProject={false} />
      ) : (
        <EmptyState
          title="No components yet"
          description={
            project.archivedAt
              ? "Restore this project to add components."
              : "Components you generate for this project appear here."
          }
        />
      )}
    </PageContainer>
  );
}
