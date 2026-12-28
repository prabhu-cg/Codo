import "server-only";
import { notFound } from "next/navigation";
import { requireUser } from "@/features/auth/queries";
import { db } from "@/server/db";
import { projectId, type ProjectSort } from "./schema";

const ORDER = {
  updated: { updatedAt: "desc" },
  created: { createdAt: "desc" },
  name: { name: "asc" },
} as const;

export async function listProjects({
  q = "",
  sort = "updated",
  view = "active",
  take,
}: {
  q?: string;
  sort?: ProjectSort;
  view?: "active" | "archived";
  take?: number;
} = {}) {
  const user = await requireUser();
  return db.project.findMany({
    where: {
      ownerId: user.id,
      archivedAt: view === "archived" ? { not: null } : null,
      ...(q && { name: { contains: q, mode: "insensitive" } }),
    },
    orderBy: ORDER[sort],
    include: {
      _count: { select: { components: true } },
      components: {
        orderBy: { updatedAt: "desc" },
        select: { id: true, name: true },
        take: 3,
      },
    },
    take,
  });
}

/** Someone else's project looks exactly like one that doesn't exist. */
export async function getProject(id: string) {
  const user = await requireUser();
  if (!projectId.safeParse(id).success) notFound();
  const project = await db.project.findFirst({
    where: { id, ownerId: user.id },
  });
  if (!project) notFound();
  return project;
}
