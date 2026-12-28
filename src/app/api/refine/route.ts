import type { NextRequest } from "next/server";
import { authorise, stream } from "@/features/generation/api";
import { GenerationError } from "@/features/generation/errors";
import { refineComponent } from "@/features/generation/orchestrator";
import { parsePrompt } from "@/features/generation/prompt";
import { refineRequestSchema } from "@/features/generation/request";
import {
  checkDailyCapacity,
  checkUserRate,
  reserveGeneration,
} from "@/features/generation/usage";
import { addVersion, readState } from "@/features/workbench/store";
import { openGateway } from "@/server/ai/gateway";
import { db } from "@/server/db";

export const maxDuration = 120;

/**
 * Adds a refined version without making it current: the user compares it and
 * decides. Counts against the allowance like a generation.
 */
export async function POST(request: NextRequest) {
  const { refused, user, body } = await authorise(request, refineRequestSchema);
  if (refused) return refused;
  const { componentId, requestId, keep } = body;

  return stream(async ({ send, reserved }) => {
    const instruction = parsePrompt(body.instruction);
    const gateway = await openGateway(user.id);
    const state = await readState(user.id, componentId);
    if (!state) throw new GenerationError("internal", "Component not found.");
    const { current, language, project } = state;
    await checkUserRate(user.id);

    const { generation, repeated } = await reserveGeneration({
      userId: user.id,
      requestId,
      componentId,
      projectId: project?.id ?? null,
      prompt: instruction,
      language,
      mode: gateway.mode,
      provider: gateway.id,
      model: gateway.model,
    });
    if (repeated) {
      if (
        generation.status !== "SUCCEEDED" ||
        generation.componentId !== componentId
      )
        throw new GenerationError(
          "internal",
          "That request was already handled.",
        );
      send({ type: "done", id: componentId });
      return;
    }
    reserved(generation.id, gateway.record);
    await checkDailyCapacity(user.id, gateway.mode);

    const output = await refineComponent({
      instruction,
      spec: current.spec,
      requirements: current.requirements.filter((r) => keep.includes(r)),
      selection: {
        framework: "react",
        language,
        css: state.css,
        library: state.library,
      },
      provider: gateway,
      onStage: (stage) => send({ type: "stage", stage }),
    });
    const names = new Set(
      [...output.spec.props, ...output.spec.variants].map((p) => p.name),
    );
    const number = await db.$transaction(async (tx) => {
      // Locks the row, so version numbers cannot collide.
      await tx.component.update({
        where: { id: componentId },
        data: { updatedAt: new Date() },
      });
      await tx.generation.update({
        where: { id: generation.id },
        data: {
          status: "SUCCEEDED",
          name: output.spec.name,
          spec: output.spec,
          files: output.files,
          ...gateway.record(),
        },
      });
      return addVersion(tx, componentId, {
        source: "REFINED",
        label: instruction,
        spec: output.spec,
        code: output.files[0].content,
        readme: output.files[1].content,
        values: Object.fromEntries(
          Object.entries(current.values).filter(([name]) => names.has(name)),
        ),
        requirements: output.requirements,
        handEdited: false,
      });
    });
    send({ type: "done", id: componentId, version: number });
  });
}
