import "server-only";
import { listProjects } from "@/features/projects/queries";
import { getActiveAI } from "@/features/providers/queries";
import type { NewComponentContext } from "./new-component";
import { getUsage } from "./queries";

export async function getNewComponentContext(): Promise<NewComponentContext> {
  const [projects, usage, ai] = await Promise.all([
    listProjects(),
    getUsage(),
    getActiveAI(),
  ]);
  return {
    projects: projects.map(({ id, name }) => ({ id, name })),
    note: ai.byok
      ? `Using your ${ai.provider} key with ${ai.model}. ${ai.provider} bills you; no managed generations are used.`
      : `${usage.used} of ${usage.limit} managed generations used this month. Failed attempts don't count.`,
  };
}
