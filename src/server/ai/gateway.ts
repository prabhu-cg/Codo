import "server-only";
import {
  estimateCost,
  findModel,
  isOffered,
  MANAGED_PROVIDER,
  PROVIDERS,
  type ProviderId,
} from "@/lib/ai-catalog";
import { db } from "@/server/db";
import { logger } from "@/server/logger";
import { encryptionConfigured, open, ownerOf } from "./credentials";
import { createProvider } from "./index";
import { AIError, type AIProvider, type AIRequest } from "./types";

export type AIMode = "MANAGED" | "BYOK";

/** One user's way to the AI for one generation, keeping count as it goes. */
export type Gateway = AIProvider & {
  mode: AIMode;
  id: ProviderId;
  model: string;
  /** What to write to the usage record, whether or not it succeeded. */
  record(): {
    provider: ProviderId;
    mode: AIMode;
    model: string;
    inputTokens: number;
    outputTokens: number;
    costUsd: number | null;
    durationMs: number;
  };
};

/** Which connection this user generates with; null means Codo-managed AI. */
export async function activeConnection(userId: string) {
  const profile = await db.profile.findUnique({
    where: { id: userId },
    select: { defaultProvider: true },
  });
  if (!profile?.defaultProvider) return null;
  const connection = await db.providerConnection.findUnique({
    where: {
      userId_provider: { userId, provider: profile.defaultProvider },
    },
  });
  // A chosen provider never silently falls back to managed AI.
  if (!connection) throw new AIError("not_configured", "no connection");
  return connection;
}

/**
 * Resolves provider, model and credentials from the database. Nothing about
 * the choice comes from the request.
 */
export async function openGateway(userId: string): Promise<Gateway> {
  const connection = await activeConnection(userId);
  if (!connection) {
    const key = process.env.GROQ_API_KEY;
    if (!key) throw new AIError("not_configured");
    const model =
      process.env.GROQ_MODEL || PROVIDERS[MANAGED_PROVIDER].models[0].id;
    return metered(
      createProvider(MANAGED_PROVIDER, key, model),
      "MANAGED",
      MANAGED_PROVIDER,
      model,
    );
  }

  const { provider, model } = connection;
  if (!isOffered(provider) || !findModel(provider, model)) {
    const error = new AIError("model_unavailable", "not in catalogue");
    error.byok = true;
    throw error;
  }
  if (!encryptionConfigured()) throw new AIError("not_configured");
  let key: string;
  try {
    key = open(connection, ownerOf(connection));
  } catch {
    const error = new AIError("invalid_key", "cannot decrypt");
    error.byok = true;
    throw error;
  }
  return metered(
    createProvider(provider, key, model),
    "BYOK",
    provider,
    model,
    (code) =>
      db.providerConnection
        .updateMany({
          // Only if the key has not been replaced in the meantime.
          where: { userId, provider, ciphertext: connection.ciphertext },
          data: { status: code, checkedAt: new Date() },
        })
        .catch((error: unknown) =>
          logger.error("provider.status_failed", { error }),
        ),
  );
}

function metered(
  provider: AIProvider,
  mode: AIMode,
  id: ProviderId,
  model: string,
  onBrokenKey?: (code: string) => unknown,
): Gateway {
  const limit = findModel(id, model)?.maxOutputTokens;
  const usage = { inputTokens: 0, outputTokens: 0 };
  const started = Date.now();
  let served = model;

  return {
    id,
    mode,
    model,
    checkAccess: (signal) => provider.checkAccess(signal),
    async generateStructured(request: AIRequest) {
      try {
        const result = await provider.generateStructured({
          ...request,
          ...(limit &&
            request.maxOutputTokens && {
              maxOutputTokens: Math.min(request.maxOutputTokens, limit),
            }),
        });
        served = result.model;
        usage.inputTokens += result.usage.inputTokens;
        usage.outputTokens += result.usage.outputTokens;
        return result;
      } catch (error) {
        if (error instanceof AIError && mode === "BYOK") {
          error.byok = true;
          if (error.code === "invalid_key" || error.code === "no_credit")
            await onBrokenKey?.(error.code);
        }
        throw error;
      }
    },
    record: () => ({
      provider: id,
      mode,
      model: served,
      ...usage,
      costUsd: estimateCost(id, served, usage),
      durationMs: Date.now() - started,
    }),
  };
}
