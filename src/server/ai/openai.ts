import "server-only";
import { PROVIDERS } from "@/lib/ai-catalog";
import { chatCompletionsProvider } from "./chat-completions";

export const createOpenAIProvider = (
  apiKey: string,
  model = PROVIDERS.openai.models[0].id,
) =>
  chatCompletionsProvider({
    id: "openai",
    baseUrl: "https://api.openai.com/v1",
    apiKey,
    model,
    params: (maxOutputTokens) => ({
      reasoning_effort: "low",
      // Reasoning is counted against this limit too.
      max_completion_tokens: maxOutputTokens * 3,
    }),
  });
