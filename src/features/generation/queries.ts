import "server-only";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/features/auth/queries";
import { db } from "@/server/db";
import type { GeneratedFile } from "./adapters/types";
import type { ComponentSpec } from "./spec";
import { countUsage, monthlyLimit } from "./usage";

export async function getUsage() {
  const user = await requireUser();
  return { used: await countUsage(user.id), limit: monthlyLimit() };
}

export async function listComponents(projectId?: string) {
  const user = await requireUser();
  return db.generation.findMany({
    where: {
      userId: user.id,
      status: "SUCCEEDED",
      ...(projectId && { projectId }),
    },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, language: true, createdAt: true },
    take: 100,
  });
}

export async function getComponent(id: string) {
  const user = await requireUser();
  if (!z.uuid().safeParse(id).success) notFound();
  const row = await db.generation.findFirst({
    where: { id, userId: user.id, status: "SUCCEEDED" },
    include: { project: { select: { id: true, name: true } } },
  });
  if (!row) notFound();
  // Written only by the generator, from validated values.
  return {
    ...row,
    spec: row.spec as unknown as ComponentSpec,
    files: row.files as unknown as GeneratedFile[],
  };
}
