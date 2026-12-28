import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { PROVIDERS } from "@/lib/ai-catalog";
import { AIError, type AIProvider } from "./types";

/** Error types only: messages can echo request details. */
function failure(error: unknown, signal: AbortSignal): AIError {
  if (signal.aborted) return new AIError("timeout");
  if (!(error instanceof Anthropic.APIError))
    return new AIError("provider_error", "network");
  const detail = `http ${error.status ?? "-"} ${error.type ?? ""}`.trim();
  if (
    error instanceof Anthropic.AuthenticationError ||
    error instanceof Anthropic.PermissionDeniedError
  )
    return new AIError("invalid_key", detail);
  if (error instanceof Anthropic.NotFoundError)
    return new AIError("model_unavailable", detail);
  if (error instanceof Anthropic.RateLimitError)
    return new AIError("rate_limited", detail);
  if (error.status === 402 || error.type === "billing_error")
    return new AIError("no_credit", detail);
  return new AIError("provider_error", detail);
}

export function createAnthropicProvider(
  apiKey: string,
  model = PROVIDERS.anthropic.models[0].id,
): AIProvider {
  const client = new Anthropic({
    apiKey,
    // Never the server's own credentials or a different endpoint.
    authToken: null,
    baseURL: "https://api.anthropic.com",
    maxRetries: 1,
    logLevel: "off",
  });
  // Haiku has no server-side fallback for refusals.
  const fallback = !model.startsWith("claude-haiku");

  return {
    id: "anthropic",
    async checkAccess(signal) {
      try {
        await client.models.retrieve(model, {}, { signal });
      } catch (error) {
        throw failure(error, signal);
      }
    },

    async generateStructured({ system, user, schema, signal }) {
      let response;
      try {
        response = await client.beta.messages.create(
          {
            model,
            // Thinking is counted against this limit too.
            max_tokens: 16_000,
            system,
            messages: [{ role: "user", content: user }],
            output_config: {
              effort: "low",
              format: { type: "json_schema", schema },
            },
            ...(fallback && {
              betas: ["server-side-fallback-2026-07-01"],
              fallbacks: "default" as const,
            }),
          },
          { signal },
        );
      } catch (error) {
        throw failure(error, signal);
      }

      if (response.stop_reason === "refusal")
        throw new AIError("refused", "stop refusal");
      if (response.stop_reason !== "end_turn")
        throw new AIError("incomplete_output", `stop ${response.stop_reason}`);
      const text = response.content.findLast((b) => b.type === "text");
      let data: unknown;
      try {
        data = JSON.parse(text?.text ?? "");
      } catch {
        throw new AIError("incomplete_output", "unparseable JSON");
      }
      const { usage } = response;
      return {
        data,
        model: response.model,
        usage: {
          inputTokens:
            usage.input_tokens +
            (usage.cache_creation_input_tokens ?? 0) +
            (usage.cache_read_input_tokens ?? 0),
          outputTokens: usage.output_tokens,
        },
      };
    },
  };
}
