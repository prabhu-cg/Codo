import { z } from "zod";
import { PROVIDER_IDS } from "@/lib/ai-catalog";

export const providerSchema = z.enum(PROVIDER_IDS);

/** Printable characters only: anything else could break the request header. */
export const apiKeySchema = z
  .string()
  .trim()
  .regex(/^[\x21-\x7e]{16,300}$/, "That doesn't look like an API key.");

export const connectSchema = z.strictObject({
  provider: providerSchema,
  apiKey: apiKeySchema,
  model: z.string().max(80),
});
export type ConnectInput = z.input<typeof connectSchema>;
