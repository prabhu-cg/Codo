import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { Badge } from "@/components/ui/badge";
import { ProjectMenu } from "@/features/projects/project-controls";
import { getProject } from "@/features/projects/queries";

export const metadata: Metadata = { title: "Project" };

export default async function ProjectPage({
  params,
}: PageProps<"/app/projects/[id]">) {
  const project = await getProject((await params).id);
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
      <EmptyState
        title="No components yet"
        description="Components will live here once generation is available."
      />
    </PageContainer>
  );
}
