"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/features/auth/queries";
import { buildPackage } from "@/features/export/package";
import { resolveStack } from "@/features/generation/adapters/registry";
import { compileSpec, draftOf } from "@/features/generation/orchestrator";
import { restingValues } from "./states";
import { checkPackage } from "@/features/validation/check";
import { checkSchema, reportText } from "@/features/validation/report";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { logger } from "@/server/logger";
import { withinRateLimit } from "@/server/rate-limit";
import { applyValues } from "./defaults";
import {
  type Snapshot,
  snapshotSchema,
  valuesSchema,
  type Values,
  type WorkbenchState,
} from "./schema";
import { addVersion, readState, toVersion, WorkbenchError } from "./store";

type Result<T> = ({ success: true } & T) | { success: false; error: string };
type Tx = Prisma.TransactionClient;

const id = z.uuid();
const counter = z.number().int().nonnegative();
const label = z.string().trim().max(80);

const CONFLICT =
  "This component changed somewhere else. Reload the page to continue.";

/** Signed-in, owner-only, with expected failures returned as messages. */
async function guarded<T>(
  componentId: string,
  work: (userId: string) => Promise<T>,
): Promise<Result<T>> {
  const user = await requireUser();
  try {
    if (!id.safeParse(componentId).success)
      throw new WorkbenchError("Component not found.");
    return { success: true, ...(await work(user.id)) };
  } catch (error) {
    if (error instanceof WorkbenchError)
      return { success: false, error: error.message };
    if (error instanceof z.ZodError)
      return { success: false, error: error.issues[0].message };
    logger.error("workbench.failed", { error });
    return { success: false, error: "Something went wrong. Try again." };
  }
}

/** Claims the next revision, so two tabs cannot overwrite each other. */
async function claim(
  tx: Tx,
  userId: string,
  componentId: string,
  revision: number,
  data: Prisma.ComponentUncheckedUpdateManyInput,
) {
  const { count } = await tx.component.updateMany({
    where: { id: componentId, userId, revision: counter.parse(revision) },
    data: { ...data, revision: { increment: 1 } },
  });
  if (!count) throw new WorkbenchError(CONFLICT);
  return tx.component.findUniqueOrThrow({ where: { id: componentId } });
}

async function version(tx: Tx, componentId: string, number: number) {
  const row = await tx.componentVersion.findUnique({
    where: {
      componentId_number: { componentId, number: counter.parse(number) },
    },
  });
  if (!row) throw new WorkbenchError("That version doesn't exist.");
  return toVersion(row);
}

/** Saves unsaved edits as a version of their own. */
async function keep(
  tx: Tx,
  componentId: string,
  currentNumber: number,
  snapshot: Snapshot,
  name: string,
) {
  const current = await version(tx, componentId, currentNumber);
  return addVersion(tx, componentId, {
    ...current,
    ...snapshot,
    source: "EDITED",
    label: name,
    handEdited: current.handEdited || snapshot.code !== current.code,
    baseNumber: current.baseNumber,
  });
}

async function fresh(userId: string, componentId: string) {
  const state = await readState(userId, componentId);
  if (!state) throw new WorkbenchError("Component not found.");
  revalidatePath("/app/components");
  return { state };
}

export async function loadWorkbench(
  componentId: string,
): Promise<Result<{ state: WorkbenchState }>> {
  return guarded(componentId, (userId) => fresh(userId, componentId));
}

export async function loadVersion(componentId: string, number: number) {
  return guarded(componentId, async (userId) => {
    const owned = await db.component.findFirst({
      where: { id: componentId, userId },
      select: { id: true },
    });
    if (!owned) throw new WorkbenchError("Component not found.");
    return { version: await version(db, componentId, number) };
  });
}

export async function saveDraft(
  componentId: string,
  revision: number,
  draft: Snapshot | null,
) {
  return guarded(componentId, async (userId) => {
    const value = draft === null ? null : snapshotSchema.parse(draft);
    const row = await db.$transaction((tx) =>
      claim(tx, userId, componentId, revision, {
        draft: (value as Prisma.InputJsonObject | null) ?? Prisma.DbNull,
      }),
    );
    return { revision: row.revision };
  });
}

export async function saveVersion(
  componentId: string,
  revision: number,
  snapshot: Snapshot,
  name = "",
) {
  return guarded(componentId, async (userId) => {
    const value = snapshotSchema.parse(snapshot);
    await db.$transaction(async (tx) => {
      const row = await claim(tx, userId, componentId, revision, {
        draft: Prisma.DbNull,
      });
      const number = await keep(
        tx,
        componentId,
        row.currentNumber,
        value,
        label.parse(name) || "Saved edits",
      );
      await tx.component.update({
        where: { id: componentId },
        data: { currentNumber: number },
      });
    });
    return fresh(userId, componentId);
  });
}

/**
 * Restore, reset and accepting a refinement: point at another version. Nothing
 * is overwritten, and unsaved edits are kept as a version first.
 */
export async function switchVersion(
  componentId: string,
  revision: number,
  number: number,
  unsaved: Snapshot | null,
) {
  return guarded(componentId, async (userId) => {
    const value = unsaved === null ? null : snapshotSchema.parse(unsaved);
    await db.$transaction(async (tx) => {
      const row = await claim(tx, userId, componentId, revision, {
        draft: Prisma.DbNull,
      });
      const target = await version(tx, componentId, number);
      if (value)
        await keep(
          tx,
          componentId,
          row.currentNumber,
          value,
          "Unsaved edits, kept automatically",
        );
      await tx.component.update({
        where: { id: componentId },
        data: { currentNumber: target.number, name: target.spec.name },
      });
    });
    return fresh(userId, componentId);
  });
}

/** Writes the inspector's values into the specification and recompiles. */
export async function saveDefaults(
  componentId: string,
  revision: number,
  values: Values,
  rebuild = false,
) {
  return guarded(componentId, async (userId) => {
    const chosen = valuesSchema.parse(values);
    const state = await readState(userId, componentId);
    if (!state) throw new WorkbenchError("Component not found.");
    const { current } = state;
    if (
      current.handEdited ||
      (state.draft?.code ?? current.code) !== current.code
    )
      throw new WorkbenchError(
        "The code has hand edits, so new defaults would overwrite them. Change the code instead.",
      );
    const built = await compileSpec(
      applyValues(draftOf(current.spec), {
        ...chosen,
        ...restingValues(current.spec),
      }),
      {
        framework: "react",
        language: state.language,
        css: state.css,
        library: state.library,
      },
    ).catch(() => {
      throw new WorkbenchError("Those values can't be used as defaults.");
    });
    await db.$transaction(async (tx) => {
      await claim(tx, userId, componentId, revision, { draft: Prisma.DbNull });
      const number = await addVersion(tx, componentId, {
        source: "EDITED",
        label: rebuild === true ? "Rebuilt" : "New defaults",
        spec: built.spec,
        code: built.files[0].content,
        readme: built.files[1].content,
        values: {},
        requirements: current.requirements,
        handEdited: false,
      });
      await tx.component.update({
        where: { id: componentId },
        data: { currentNumber: number },
      });
    });
    return fresh(userId, componentId);
  });
}

/** The package for the code on screen, with what it should be checked for. */
async function packageOfCode(
  userId: string,
  componentId: string,
  code: string,
  validation = "",
) {
  const state = await readState(userId, componentId);
  if (!state) throw new WorkbenchError("Component not found.");
  const selection = {
    framework: "react",
    language: state.language,
    css: state.css,
    library: state.library,
  };
  const stack = resolveStack(selection);
  if (!stack) throw new WorkbenchError("That stack isn't supported any more.");
  const { spec } = state.current;
  const files = await buildPackage({
    spec,
    code: snapshotSchema.shape.code.parse(code),
    selection,
    validation,
  });
  return {
    files,
    component: `src/${spec.name}.${stack.language.extension}`,
    peerDependencies: stack.peerDependencies,
  };
}

/** Static checks. The preview runs the rest in the browser. */
export async function checkComponent(componentId: string, code: string) {
  return guarded(componentId, async (userId) => {
    // Type-checking costs real time on the server.
    if (!(await withinRateLimit(`check:${userId}`, 10, 60_000)))
      throw new WorkbenchError("Too many checks. Wait a minute.");
    const pkg = await packageOfCode(userId, componentId, code);
    return {
      checks: checkPackage(pkg.files, pkg.component, pkg.peerDependencies),
    };
  });
}

export async function exportPackage(
  componentId: string,
  code: string,
  checks: unknown,
) {
  return guarded(componentId, async (userId) => {
    const report = z.array(checkSchema).max(7).parse(checks);
    const pkg = await packageOfCode(
      userId,
      componentId,
      code,
      report.length ? reportText(report) : "",
    );
    return { files: pkg.files };
  });
}

/** A copy of what is on screen. Costs no generation. */
export async function duplicateComponent(componentId: string) {
  return guarded(componentId, async (userId) => {
    const state = await readState(userId, componentId);
    if (!state) throw new WorkbenchError("Component not found.");
    const { current, draft } = state;
    // Copies cost no generation, so limit how fast they can pile up.
    if (!(await withinRateLimit(`duplicate:${userId}`, 10, 60_000)))
      throw new WorkbenchError(
        "You're duplicating too quickly. Wait a minute.",
      );
    const copy = await db.$transaction(async (tx) => {
      const created = await tx.component.create({
        data: {
          userId,
          projectId: state.project?.id ?? null,
          prompt: state.prompt,
          language: state.language,
          css: state.css,
          library: state.library,
          name: `${state.name} copy`,
        },
      });
      await addVersion(tx, created.id, {
        ...current,
        ...(draft ?? {}),
        label: `Copy of ${state.name}`,
        handEdited:
          current.handEdited || (!!draft && draft.code !== current.code),
        baseNumber: undefined,
      });
      return created;
    });
    revalidatePath("/app/components");
    return { id: copy.id };
  });
}
