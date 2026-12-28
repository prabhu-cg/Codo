import type { Metadata } from "next";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { findExample } from "@/features/examples/data";
import { Generator } from "@/features/generation/generator";
import { getUsage } from "@/features/generation/queries";
import { listProjects } from "@/features/projects/queries";

export const metadata: Metadata = { title: "New component" };

export default async function NewComponentPage({
  searchParams,
}: PageProps<"/app/new">) {
  const params = await searchParams;
  const example = findExample(params.example);
  const [projects, usage] = await Promise.all([listProjects(), getUsage()]);
  const project = projects.find((p) => p.id === params.project);

  return (
    <PageContainer className="max-w-3xl">
      <PageHeader
        title="New component"
        description={`${usage.used} of ${usage.limit} managed generations used this month. Failed attempts don't count.`}
      />
      <Generator
        initialPrompt={
          example
            ? `A ${example.title.toLowerCase()}: ${example.description}`
            : ""
        }
        initialProjectId={project?.id ?? ""}
        projects={projects.map(({ id, name }) => ({ id, name }))}
      />
    </PageContainer>
  );
}
