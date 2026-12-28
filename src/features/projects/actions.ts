"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/features/auth/queries";
import { type ActionResult, invalid } from "@/lib/action-result";
import { db } from "@/server/db";
import { copyName, projectId, projectName } from "./schema";

const NOT_FOUND: ActionResult = { success: false, error: "Project not found" };

/** Every write is filtered by owner, so a foreign ID changes nothing. */
async function owned(id: string) {
  const user = await requireUser();
  if (!projectId.safeParse(id).success) return null;
  return { id, ownerId: user.id };
}

function done(count = 1): ActionResult {
  if (count === 0) return NOT_FOUND;
  revalidatePath("/app", "layout");
  return { success: true };
}

export async function createProject(name: string): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = projectName.safeParse(name);
  if (!parsed.success) return invalid(parsed.error);
  await db.project.create({ data: { ownerId: user.id, name: parsed.data } });
  return done();
}

export async function renameProject(
  id: string,
  name: string,
): Promise<ActionResult> {
  const where = await owned(id);
  const parsed = projectName.safeParse(name);
  if (!parsed.success) return invalid(parsed.error);
  if (!where) return NOT_FOUND;
  const { count } = await db.project.updateMany({
    where,
    data: { name: parsed.data },
  });
  return done(count);
}

export async function duplicateProject(id: string): Promise<ActionResult> {
  const where = await owned(id);
  const source = where && (await db.project.findFirst({ where }));
  if (!source) return NOT_FOUND;
  await db.project.create({
    data: { ownerId: source.ownerId, name: copyName(source.name) },
  });
  return done();
}

export async function setProjectArchived(
  id: string,
  archived: boolean,
): Promise<ActionResult> {
  const where = await owned(id);
  if (!where) return NOT_FOUND;
  const { count } = await db.project.updateMany({
    where,
    data: { archivedAt: archived ? new Date() : null },
  });
  return done(count);
}

export async function deleteProject(id: string): Promise<ActionResult> {
  const where = await owned(id);
  if (!where) return NOT_FOUND;
  const { count } = await db.project.deleteMany({ where });
  return done(count);
}
