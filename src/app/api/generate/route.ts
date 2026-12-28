import type { NextRequest } from "next/server";
import { getUser } from "@/features/auth/queries";
import { resolveStack } from "@/features/generation/adapters/registry";
import { GenerationError } from "@/features/generation/errors";
import { generateComponent } from "@/features/generation/orchestrator";
import { parsePrompt } from "@/features/generation/prompt";
import {
  type GenerateEvent,
  generateRequestSchema,
} from "@/features/generation/request";
import {
  checkDailyCapacity,
  checkUserRate,
  reserveGeneration,
} from "@/features/generation/usage";
import { getManagedProvider } from "@/server/ai";
import { AIError } from "@/server/ai/types";
import { db } from "@/server/db";
import { logger } from "@/server/logger";

export const maxDuration = 120;

function asGenerationError(error: unknown): GenerationError {
  if (error instanceof GenerationError) return error;
  if (error instanceof AIError) return new GenerationError(error.code);
  return new GenerationError("internal");
}

const refuse = (status: number, code: string, message: string) =>
  Response.json({ type: "error", code, message } satisfies GenerateEvent, {
    status,
  });

export async function POST(request: NextRequest) {
  // Same-origin only: this spends the signed-in user's allowance.
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && (!URL.canParse(origin) || new URL(origin).host !== host)) {
    return refuse(403, "forbidden", "Request not allowed.");
  }
  const user = await getUser();
  if (!user) return refuse(401, "signed_out", "Log in again to generate.");

  const body = generateRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success)
    return refuse(400, "invalid_request", "That request wasn't valid.");
  const { projectId, requestId, ...input } = body.data;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: GenerateEvent) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          // The browser went away; the result is still saved.
        }
      };
      let pendingId: string | null = null;
      try {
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
        const provider = getManagedProvider();
        if (projectId) {
          const project = await db.project.findFirst({
            where: { id: projectId, ownerId: user.id },
            select: { id: true },
          });
          if (!project)
            throw new GenerationError("internal", "Project not found.");
        }
        await checkUserRate(user.id);

        const { generation, repeated } = await reserveGeneration({
          userId: user.id,
          requestId,
          projectId,
          prompt,
          language: input.language,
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
        pendingId = generation.id;
        await checkDailyCapacity();

        const output = await generateComponent({
          prompt,
          selection,
          provider,
          onStage: (stage) => send({ type: "stage", stage }),
        });
        await db.generation.update({
          where: { id: generation.id },
          data: {
            status: "SUCCEEDED",
            name: output.spec.name,
            spec: output.spec,
            files: output.files,
            model: output.model,
            ...output.usage,
          },
        });
        send({ type: "done", id: generation.id });
      } catch (error) {
        const failure = asGenerationError(error);
        logger.warn("generation.failed", {
          code: failure.code,
          reason: error instanceof AIError ? error.detail : undefined,
          ...(failure.code === "internal" && { error }),
        });
        if (pendingId) {
          await db.generation
            .update({
              where: { id: pendingId },
              data: { status: "FAILED", errorCode: failure.code },
            })
            .catch((e: unknown) =>
              logger.error("generation.mark_failed", { error: e }),
            );
        }
        send({
          type: "error",
          code: failure.code,
          message: failure.userMessage,
        });
      } finally {
        try {
          controller.close();
        } catch {
          // Already closed by the client.
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
