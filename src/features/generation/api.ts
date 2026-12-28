import "server-only";
import type { NextRequest } from "next/server";
import type { z } from "zod";
import { getUser } from "@/features/auth/queries";
import { db } from "@/server/db";
import { logger } from "@/server/logger";
import { AIError } from "@/server/ai/types";
import { ERROR_MESSAGES, type ErrorCode, GenerationError } from "./errors";
import type { GenerateEvent } from "./request";

/* What the two AI endpoints share: who may call, streaming and failure. */

const refuse = (status: number, code: string, message: string) =>
  Response.json({ type: "error", code, message } satisfies GenerateEvent, {
    status,
  });

export async function authorise<T>(request: NextRequest, schema: z.ZodType<T>) {
  // Same-origin only: this spends the signed-in user's allowance.
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && (!URL.canParse(origin) || new URL(origin).host !== host)) {
    return { refused: refuse(403, "forbidden", "Request not allowed.") };
  }
  const user = await getUser();
  if (!user)
    return { refused: refuse(401, "signed_out", "Log in again to generate.") };
  const body = schema.safeParse(await request.json().catch(() => null));
  if (!body.success)
    return {
      refused: refuse(400, "invalid_request", "That request wasn't valid."),
    };
  return { user, body: body.data };
}

function asGenerationError(error: unknown): GenerationError {
  if (error instanceof GenerationError) return error;
  if (error instanceof AIError) {
    const own = `byok_${error.code}`;
    return new GenerationError(
      error.byok && own in ERROR_MESSAGES ? (own as ErrorCode) : error.code,
    );
  }
  return new GenerationError("internal");
}

type Work = (context: {
  send: (event: GenerateEvent) => void;
  /** Marks the reserved row, so a later failure is recorded against it. */
  reserved: (generationId: string, usage?: () => object) => void;
}) => Promise<void>;

/** Newline-delimited JSON. A failure marks the reservation and frees it. */
export function stream(work: Work): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      const send = (event: GenerateEvent) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          // The browser went away; the result is still saved.
        }
      };
      let pending: { id: string; usage?: () => object } | null = null;
      try {
        await work({
          send,
          reserved: (id, usage) => (pending = { id, usage }),
        });
      } catch (error) {
        const failure = asGenerationError(error);
        logger.warn("generation.failed", {
          code: failure.code,
          reason: error instanceof AIError ? error.detail : undefined,
          ...(failure.code === "internal" && { error }),
        });
        // Assigned inside the callback above, which TypeScript cannot see.
        const attempt = pending as { id: string; usage?: () => object } | null;
        if (attempt) {
          await db.generation
            .update({
              where: { id: attempt.id },
              data: {
                ...attempt.usage?.(),
                status: "FAILED",
                errorCode: failure.code,
              },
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
  return new Response(body, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
