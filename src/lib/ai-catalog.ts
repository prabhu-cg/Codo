/**
 * Which providers and models Codo offers. Data only, safe to import anywhere.
 *
 * `verified` is true once `pnpm test:live` has passed against the real service;
 * only verified providers are offered to users. Prices are US dollars per
 * million tokens (list prices, December 2026) and are used for estimates only.
 */
export type ModelInfo = {
  id: string;
  label: string;
  maxOutputTokens: number;
  price: { input: number; output: number };
};

export const PROVIDER_IDS = ["groq", "openai", "anthropic"] as const;
export type ProviderId = (typeof PROVIDER_IDS)[number];

export type ProviderInfo = {
  name: string;
  verified: boolean;
  keysUrl: string;
  billing: string;
  /** The first is the default. All must support structured output. */
  models: ModelInfo[];
};

const model = (
  id: string,
  label: string,
  input: number,
  output: number,
  maxOutputTokens: number,
): ModelInfo => ({ id, label, maxOutputTokens, price: { input, output } });

export const PROVIDERS: Record<ProviderId, ProviderInfo> = {
  groq: {
    name: "Groq",
    verified: true,
    keysUrl: "https://console.groq.com/keys",
    billing:
      "Groq bills your Groq account for every request, including failed attempts and repairs.",
    models: [
      model("openai/gpt-oss-120b", "GPT-OSS 120B", 0.33, 0.71, 65_536),
      // GPT-OSS 20B is left out: in live tests its replies ran past the output
      // limit before the specification was complete.
    ],
  },
  openai: {
    name: "OpenAI",
    verified: false,
    keysUrl: "https://platform.openai.com/api-keys",
    billing:
      "OpenAI bills your OpenAI account for every request, including failed attempts and repairs.",
    models: [
      model("gpt-6.2-sol", "GPT-6.2 Sol", 2, 10, 128_000),
      model("gpt-6.1-terra", "GPT-6.1 Terra", 1, 5, 128_000),
      model("gpt-6-luna", "GPT-6 Luna", 0.1, 0.5, 128_000),
    ],
  },
  anthropic: {
    name: "Anthropic",
    verified: false,
    keysUrl: "https://platform.claude.com/settings/keys",
    billing:
      "Anthropic bills your Anthropic account for every request, including failed attempts and repairs.",
    models: [
      model("claude-opus-5-6", "Claude Opus 5.6", 4, 20, 128_000),
      model("claude-sonnet-5-6", "Claude Sonnet 5.6", 2, 10, 128_000),
      // Priced for prompts up to 100K tokens; Codo's are far smaller.
      model("claude-haiku-5-5", "Claude Haiku 5.5", 0.1, 0.5, 128_000),
    ],
  },
};

/** Who serves Codo-managed AI. */
export const MANAGED_PROVIDER: ProviderId = "groq";

export const isOffered = (id: string): id is ProviderId =>
  PROVIDER_IDS.includes(id as ProviderId) &&
  PROVIDERS[id as ProviderId].verified;

export const findModel = (provider: ProviderId, id: string) =>
  PROVIDERS[provider].models.find((m) => m.id === id);

export function estimateCost(
  provider: ProviderId,
  modelId: string,
  usage: { inputTokens: number; outputTokens: number },
): number | null {
  // Providers may report a dated snapshot of the model that was asked for.
  const found = PROVIDERS[provider].models.find(
    (m) => modelId === m.id || modelId.startsWith(`${m.id}-`),
  );
  if (!found) return null;
  return (
    (usage.inputTokens * found.price.input +
      usage.outputTokens * found.price.output) /
    1_000_000
  );
}
