import "server-only";
import { z } from "zod";
import { AIError, type AIProvider, type AIRequest } from "./types";

/* The wire format Groq and OpenAI share. */

const responseSchema = z.object({
  model: z.string(),
  choices: z
    .array(
      z.object({
        finish_reason: z.string().nullable(),
        message: z.object({ content: z.string().nullable() }),
      }),
    )
    .min(1),
  usage: z.object({ prompt_tokens: z.number(), completion_tokens: z.number() }),
});

const modelsSchema = z.object({ data: z.array(z.object({ id: z.string() })) });

/** The reply Groq refused, when it is at least parseable JSON. */
function parseRejected(body: string): unknown {
  try {
    const text: unknown = JSON.parse(body)?.error?.failed_generation;
    return typeof text === "string" ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

/** Reads only the error's code: bodies can echo parts of the key. */
function failure(status: number, body: string): AIError {
  const code = /"code"\s*:\s*"([a-z_]+)"/.exec(body)?.[1] ?? "";
  const detail = `http ${status} ${code}`.trim();
  if (status === 401 || status === 403)
    return new AIError("invalid_key", detail);
  if (status === 402 || code === "insufficient_quota")
    return new AIError("no_credit", detail);
  if (status === 404 || code === "model_not_found")
    return new AIError("model_unavailable", detail);
  if (status === 429 || status === 413)
    return new AIError("rate_limited", detail);
  if (code === "json_validate_failed")
    return new AIError("incomplete_output", detail);
  return new AIError("provider_error", detail);
}

export function chatCompletionsProvider({
  id,
  baseUrl,
  apiKey,
  model,
  params,
}: {
  id: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  /** What differs between the vendors. */
  params: (maxOutputTokens: number) => Record<string, unknown>;
}): AIProvider {
  async function call(path: string, signal: AbortSignal, body?: unknown) {
    try {
      return await fetch(`${baseUrl}${path}`, {
        method: body ? "POST" : "GET",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal,
      });
    } catch {
      // The cause can quote request headers, so it is dropped.
      throw new AIError(
        signal.aborted ? "timeout" : "provider_error",
        "network",
      );
    }
  }

  return {
    id,
    async checkAccess(signal) {
      const response = await call("/models", signal);
      if (!response.ok)
        throw failure(response.status, await response.text().catch(() => ""));
      const list = modelsSchema.safeParse(
        await response.json().catch(() => null),
      );
      if (!list.success)
        throw new AIError("provider_error", "unexpected response shape");
      if (!list.data.data.some((m) => m.id === model))
        throw new AIError("model_unavailable", "not listed");
    },

    async generateStructured({
      system,
      user,
      schema,
      schemaName,
      signal,
      maxOutputTokens = 5000,
    }: AIRequest) {
      const response = await call("/chat/completions", signal, {
        model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: schemaName, strict: true, schema },
        },
        ...params(maxOutputTokens),
      });

      if (!response.ok) {
        const body = await response.text().catch(() => "");
        const error = failure(response.status, body);
        // Groq checks the schema after generating and rejects near misses. Hand
        // the reply back so our own validation and repair can deal with it.
        const rejected =
          error.code === "incomplete_output" && parseRejected(body);
        if (rejected) {
          return {
            data: rejected,
            model,
            usage: { inputTokens: 0, outputTokens: 0 },
          };
        }
        throw error;
      }

      const parsed = responseSchema.safeParse(
        await response.json().catch(() => null),
      );
      if (!parsed.success)
        throw new AIError("provider_error", "unexpected response shape");
      const [choice] = parsed.data.choices;
      if (choice.finish_reason === "length" || !choice.message.content) {
        throw new AIError(
          "incomplete_output",
          `finish ${choice.finish_reason}`,
        );
      }
      let data: unknown;
      try {
        data = JSON.parse(choice.message.content);
      } catch {
        throw new AIError("incomplete_output", "unparseable JSON");
      }
      return {
        data,
        model: parsed.data.model,
        usage: {
          inputTokens: parsed.data.usage.prompt_tokens,
          outputTokens: parsed.data.usage.completion_tokens,
        },
      };
    },
  };
}
