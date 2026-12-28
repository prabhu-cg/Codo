import "server-only";
import { PROVIDERS } from "@/lib/ai-catalog";
import { chatCompletionsProvider } from "./chat-completions";

export const DEFAULT_GROQ_MODEL = PROVIDERS.groq.models[0].id;

export const createGroqProvider = (
  apiKey: string,
  model = DEFAULT_GROQ_MODEL,
) =>
  chatCompletionsProvider({
    id: "groq",
    baseUrl: "https://api.groq.com/openai/v1",
    apiKey,
    model,
    params: (maxOutputTokens) => ({
      temperature: 0.2,
      reasoning_effort: "low",
      // Prompt plus this must fit the per-minute token limit.
      max_completion_tokens: maxOutputTokens,
    }),
  });
