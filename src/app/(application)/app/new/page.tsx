import type { Metadata } from "next";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { findExample } from "@/features/examples/data";
import { Generator } from "@/features/generation/generator";
import { MAX_PROMPT } from "@/features/generation/prompt";
import { getUsage } from "@/features/generation/queries";
import { getActiveAI } from "@/features/providers/queries";
import { listProjects } from "@/features/projects/queries";

export const metadata: Metadata = { title: "New component" };

export default async function NewComponentPage({
  searchParams,
}: PageProps<"/app/new">) {
  const params = await searchParams;
  const example = findExample(params.example);
  // Carried over from the home page's prompt bar through sign-up.
  const typed =
    typeof params.prompt === "string" ? params.prompt.slice(0, MAX_PROMPT) : "";
  const [projects, usage, ai] = await Promise.all([
    listProjects(),
    getUsage(),
    getActiveAI(),
  ]);
  const project = projects.find((p) => p.id === params.project);

  return (
    <PageContainer className="max-w-3xl">
      <PageHeader
        title="New component"
        description={
          ai.byok
            ? `Using your ${ai.provider} key with ${ai.model}. ${ai.provider} bills you; no managed generations are used.`
            : `${usage.used} of ${usage.limit} managed generations used this month. Failed attempts don't count.`
        }
      />
      <Generator
        initialPrompt={
          typed ||
          (example
            ? `A ${example.title.toLowerCase()}: ${example.description}`
            : "")
        }
        initialProjectId={project?.id ?? ""}
        projects={projects.map(({ id, name }) => ({ id, name }))}
      />
    </PageContainer>
  );
}
