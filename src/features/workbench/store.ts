import "server-only";
import type { GeneratedFile } from "@/features/generation/adapters/types";
import { compileSpec, draftOf } from "@/features/generation/orchestrator";
import type { ComponentSpec } from "@/features/generation/spec";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import {
  MAX_VERSIONS,
  type Snapshot,
  type Version,
  type WorkbenchState,
} from "./schema";

type Tx = Prisma.TransactionClient;

/** Thrown for outcomes the user can act on. */
export class WorkbenchError extends Error {}

type VersionInput = Omit<
  Version,
  "number" | "createdAt" | "baseNumber" | "label"
> & { label: string; baseNumber?: number };

export async function addVersion(
  tx: Tx,
  componentId: string,
  { baseNumber, spec, values, requirements, label, ...rest }: VersionInput,
): Promise<number> {
  const last = await tx.componentVersion.aggregate({
    where: { componentId },
    _max: { number: true },
  });
  const number = (last._max.number ?? 0) + 1;
  if (number > MAX_VERSIONS)
    throw new WorkbenchError(
      "This component has reached its version limit. Duplicate it to carry on.",
    );
  await tx.componentVersion.create({
    data: {
      ...rest,
      componentId,
      number,
      label: label.slice(0, 80),
      baseNumber: baseNumber ?? number,
      spec,
      values: values as Prisma.InputJsonObject,
      requirements,
    },
  });
  return number;
}

type Generated = {
  id: string;
  userId: string;
  projectId: string | null;
  prompt: string;
  language: string;
  createdAt: Date;
};

/** A finished generation becomes a component with the same id. */
export async function createFromGeneration(
  tx: Tx,
  generation: Generated,
  output: {
    spec: ComponentSpec;
    files: GeneratedFile[];
    requirements: string[];
    stack?: { css: string; library: string };
  },
): Promise<void> {
  const { id, userId, projectId, prompt, language, createdAt } = generation;
  await tx.component.create({
    data: {
      id,
      userId,
      projectId,
      prompt,
      language,
      createdAt,
      name: output.spec.name,
      ...output.stack,
    },
  });
  await addVersion(tx, id, {
    source: "GENERATED",
    label: "Generated",
    spec: output.spec,
    code: output.files[0]?.content ?? "",
    readme: output.files[1]?.content ?? "",
    values: {},
    requirements: output.requirements,
    handEdited: false,
  });
  await tx.generation.update({ where: { id }, data: { componentId: id } });
}

/** Turns generations made before the workbench existed into components. */
export async function adoptGenerations(userId: string): Promise<void> {
  const orphans = await db.generation.findMany({
    where: { userId, status: "SUCCEEDED", componentId: null },
    take: 100,
  });
  for (const row of orphans) {
    await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${row.id}))`;
      if (await tx.component.findUnique({ where: { id: row.id } })) return;
      await createFromGeneration(tx, row, {
        spec: row.spec as unknown as ComponentSpec,
        files: row.files as unknown as GeneratedFile[],
        requirements: [row.prompt.slice(0, 200)],
      });
    });
  }
}

type Row = Prisma.ComponentVersionGetPayload<object>;

export const toVersion = (row: Row): Version => ({
  number: row.number,
  source: row.source,
  label: row.label,
  createdAt: row.createdAt.toISOString(),
  // Written only by the server, from validated values.
  spec: row.spec as unknown as ComponentSpec,
  code: row.code,
  readme: row.readme,
  values: row.values as Version["values"],
  requirements: row.requirements as string[],
  handEdited: row.handEdited,
  baseNumber: row.baseNumber,
});

/** Null when the component does not exist or belongs to someone else. */
export async function readState(
  userId: string,
  id: string,
): Promise<WorkbenchState | null> {
  const component = await db.component.findFirst({
    where: { id, userId },
    include: { project: { select: { id: true, name: true } } },
  });
  if (!component) return null;
  const [current, versions] = await Promise.all([
    db.componentVersion.findUniqueOrThrow({
      where: {
        componentId_number: {
          componentId: id,
          number: component.currentNumber,
        },
      },
    }),
    db.componentVersion.findMany({
      where: { componentId: id },
      orderBy: { number: "desc" },
      select: { number: true, source: true, label: true, createdAt: true },
    }),
  ]);
  const version = toVersion(current);
  // Rebuilding would overwrite hand edits, so those are never out of date.
  const rebuilt = current.handEdited
    ? null
    : await compileSpec(draftOf(version.spec), {
        framework: "react",
        language: component.language === "js" ? "js" : "ts",
        css: component.css,
        library: component.library,
      }).catch(() => null);
  return {
    outdated: !!rebuilt && rebuilt.files[0].content !== version.code,
    id,
    name: component.name,
    language: component.language === "js" ? "js" : "ts",
    css: component.css,
    library: component.library,
    prompt: component.prompt,
    project: component.project,
    currentNumber: component.currentNumber,
    revision: component.revision,
    draft: component.draft as Snapshot | null,
    current: version,
    versions: versions.map((v) => ({
      ...v,
      createdAt: v.createdAt.toISOString(),
    })),
  };
}
