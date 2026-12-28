import "server-only";
import { createGroqProvider } from "./groq";
import { AIError, type AIProvider } from "./types";

/** Codo-managed AI. BYOK providers will be chosen here too. */
export function getManagedProvider(): AIProvider {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new AIError("not_configured");
  return createGroqProvider(key, process.env.GROQ_MODEL || undefined);
}
