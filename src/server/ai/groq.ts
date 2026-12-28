import "server-only";
import { z } from "zod";
import { AIError, type AIProvider } from "./types";

const ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
/** Must support strict structured output. */
export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";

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

/** The reply Groq refused, when it is at least parseable JSON. */
function parseRejected(body: string): unknown {
  try {
    const text: unknown = JSON.parse(body)?.error?.failed_generation;
    return typeof text === "string" ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

export function createGroqProvider(
  apiKey: string,
  model = DEFAULT_GROQ_MODEL,
): AIProvider {
  return {
    id: "groq",
    async generateStructured({
      system,
      user,
      schema,
      schemaName,
      signal,
      maxOutputTokens = 5000,
    }) {
      let response: Response;
      try {
        response = await fetch(ENDPOINT, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: system },
              { role: "user", content: user },
            ],
            temperature: 0.2,
            reasoning_effort: "low",
            // Prompt plus this must fit the per-minute token limit.
            max_completion_tokens: maxOutputTokens,
            response_format: {
              type: "json_schema",
              json_schema: { name: schemaName, strict: true, schema },
            },
          }),
          signal,
        });
      } catch {
        throw new AIError(
          signal.aborted ? "timeout" : "provider_error",
          "network",
        );
      }

      if (!response.ok) {
        const body = await response.text().catch(() => "");
        const code = /"code"\s*:\s*"([a-z_]+)"/.exec(body)?.[1] ?? "";
        const detail = `http ${response.status} ${code}`.trim();
        if (response.status === 429 || response.status === 413)
          throw new AIError("rate_limited", detail);
        // Groq checks the schema after generating and rejects near misses. Hand
        // the reply back so our own validation and repair can deal with it.
        const rejected = code === "json_validate_failed" && parseRejected(body);
        if (rejected) {
          return {
            data: rejected,
            model,
            usage: { inputTokens: 0, outputTokens: 0 },
          };
        }
        if (code === "json_validate_failed")
          throw new AIError("incomplete_output", detail);
        throw new AIError("provider_error", detail);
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
