import "server-only";
import { requireUser } from "@/features/auth/queries";
import { adoptGenerations } from "@/features/workbench/store";
import { db } from "@/server/db";
import { countUsage, monthlyLimit } from "./usage";

export async function getUsage() {
  const user = await requireUser();
  return { used: await countUsage(user.id), limit: monthlyLimit() };
}

export async function listComponents(projectId?: string) {
  const user = await requireUser();
  await adoptGenerations(user.id);
  return db.component.findMany({
    where: { userId: user.id, ...(projectId && { projectId }) },
    orderBy: { updatedAt: "desc" },
    select: { id: true, name: true, language: true, createdAt: true },
    take: 100,
  });
}
