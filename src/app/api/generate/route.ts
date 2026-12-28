import type { NextRequest } from "next/server";
import { resolveStack } from "@/features/generation/adapters/registry";
import { authorise, stream } from "@/features/generation/api";
import { GenerationError } from "@/features/generation/errors";
import { generateComponent } from "@/features/generation/orchestrator";
import { parsePrompt } from "@/features/generation/prompt";
import { generateRequestSchema } from "@/features/generation/request";
import {
  checkDailyCapacity,
  checkUserRate,
  reserveGeneration,
} from "@/features/generation/usage";
import { createFromGeneration } from "@/features/workbench/store";
import { openGateway } from "@/server/ai/gateway";
import { db } from "@/server/db";

export const maxDuration = 120;

export async function POST(request: NextRequest) {
  const { refused, user, body } = await authorise(
    request,
    generateRequestSchema,
  );
  if (refused) return refused;
  const { projectId, requestId, ...input } = body;

  return stream(async ({ send, reserved }) => {
    // Everything that can be checked for free comes before the allowance.
    const prompt = parsePrompt(input.prompt);
    const selection = {
      framework: input.framework,
      language: input.language,
      css: input.css,
      library: input.library,
    };
    if (!resolveStack(selection))
      throw new GenerationError("unsupported_stack");
    const gateway = await openGateway(user.id);
    if (projectId) {
      const project = await db.project.findFirst({
        where: { id: projectId, ownerId: user.id },
        select: { id: true },
      });
      if (!project) throw new GenerationError("internal", "Project not found.");
    }
    await checkUserRate(user.id);

    const { generation, repeated } = await reserveGeneration({
      userId: user.id,
      requestId,
      projectId,
      prompt,
      language: input.language,
      mode: gateway.mode,
      provider: gateway.id,
      model: gateway.model,
    });
    if (repeated) {
      if (generation.status !== "SUCCEEDED")
        throw new GenerationError(
          "internal",
          "That request was already handled.",
        );
      send({ type: "done", id: generation.id });
      return;
    }
    reserved(generation.id, gateway.record);
    await checkDailyCapacity(user.id, gateway.mode);

    const output = await generateComponent({
      prompt,
      selection,
      provider: gateway,
      onStage: (stage) => send({ type: "stage", stage }),
    });
    await db.$transaction(async (tx) => {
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
      await createFromGeneration(tx, generation, {
        ...output,
        stack: { css: selection.css, library: selection.library },
      });
    });
    send({ type: "done", id: generation.id });
  });
}
