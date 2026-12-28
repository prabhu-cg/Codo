import "server-only";
import type { ProviderId } from "@/lib/ai-catalog";
import { createAnthropicProvider } from "./anthropic";
import { createGroqProvider } from "./groq";
import { createOpenAIProvider } from "./openai";
import type { AIProvider } from "./types";

const FACTORIES: Record<
  ProviderId,
  (apiKey: string, model?: string) => AIProvider
> = {
  groq: createGroqProvider,
  openai: createOpenAIProvider,
  anthropic: createAnthropicProvider,
};

/** A key only ever goes to the provider it was saved for. */
export const createProvider = (
  provider: ProviderId,
  apiKey: string,
  model: string,
): AIProvider => FACTORIES[provider](apiKey, model);
