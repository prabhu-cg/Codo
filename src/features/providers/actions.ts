"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/features/auth/queries";
import { type ActionResult, invalid } from "@/lib/action-result";
import { findModel, isOffered, type ProviderId } from "@/lib/ai-catalog";
import { createProvider } from "@/server/ai";
import {
  encryptionConfigured,
  open,
  ownerOf,
  seal,
} from "@/server/ai/credentials";
import { AIError } from "@/server/ai/types";
import { db } from "@/server/db";
import { logger } from "@/server/logger";
import { withinRateLimit } from "@/server/rate-limit";
import { type ConnectInput, connectSchema, providerSchema } from "./schema";

/* Every row is addressed by the session's user ID, never one sent in. */

const fail = (error: string): ActionResult => ({ success: false, error });

const unavailable = () => fail("That provider isn't available yet.");
const notConnected = () => fail("That provider isn't connected.");

const PROBLEMS: Partial<Record<AIError["code"], string>> = {
  invalid_key: "The provider rejected this key.",
  model_unavailable: "This key can't use that model.",
  no_credit: "The provider account is out of credit or quota.",
  rate_limited: "The provider is rate limiting this key. Try again shortly.",
  timeout: "The provider took too long to answer.",
};

const changed = () => revalidatePath("/app", "layout");

/** Testing calls the provider, so it is limited per user. */
async function mayTest(userId: string): Promise<boolean> {
  return (
    (await withinRateLimit(`keytest:${userId}`, 5, 60_000)) &&
    (await withinRateLimit(`keytest-day:${userId}`, 30, 86_400_000))
  );
}

const TOO_MANY = "Too many connection tests. Wait a while and try again.";

/** Null when the key works with the model. */
async function check(
  provider: ProviderId,
  apiKey: string,
  model: string,
): Promise<AIError | null> {
  try {
    await createProvider(provider, apiKey, model).checkAccess(
      AbortSignal.timeout(10_000),
    );
    return null;
  } catch (error) {
    const failure =
      error instanceof AIError ? error : new AIError("provider_error");
    logger.warn("provider.check_failed", {
      provider,
      code: failure.code,
      reason: failure.detail,
    });
    return failure;
  }
}

const explain = (error: AIError) =>
  PROBLEMS[error.code] ?? "The provider couldn't be reached. Try again.";

/** Adds or replaces a key. It is stored only if the provider accepts it. */
export async function connectProvider(
  input: ConnectInput,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = connectSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { provider, apiKey, model } = parsed.data;
  if (!isOffered(provider) || !findModel(provider, model)) return unavailable();
  if (!encryptionConfigured()) return fail("This server can't store keys yet.");
  if (!(await mayTest(user.id))) return fail(TOO_MANY);

  const error = await check(provider, apiKey, model);
  if (error) return fail(explain(error));

  const row = {
    ...seal(apiKey, ownerOf({ userId: user.id, provider })),
    model,
    last4: apiKey.slice(-4),
    status: "connected",
    checkedAt: new Date(),
  };
  await db.providerConnection.upsert({
    where: { userId_provider: { userId: user.id, provider } },
    create: { userId: user.id, provider, ...row },
    update: row,
  });
  changed();
  return { success: true };
}

async function findOwn(input: unknown) {
  const user = await requireUser();
  const provider = providerSchema.safeParse(input);
  if (!provider.success) return { userId: user.id, connection: null };
  const connection = await db.providerConnection.findUnique({
    where: {
      userId_provider: { userId: user.id, provider: provider.data },
    },
  });
  return { userId: user.id, connection };
}

/** Tests the stored key with `model`, and records the outcome. */
async function testStored(
  input: unknown,
  model?: string,
): Promise<ActionResult> {
  const { userId, connection } = await findOwn(input);
  if (!connection) return notConnected();
  const { provider } = connection;
  const target = model ?? connection.model;
  if (!isOffered(provider) || !findModel(provider, target))
    return unavailable();
  if (!(await mayTest(userId))) return fail(TOO_MANY);

  let apiKey: string;
  try {
    apiKey = open(connection, ownerOf(connection));
  } catch {
    return fail("The stored key can't be read. Replace it.");
  }
  const error = await check(provider, apiKey, target);
  await db.providerConnection.updateMany({
    where: { userId, provider, ciphertext: connection.ciphertext },
    data: {
      status: error?.code ?? "connected",
      checkedAt: new Date(),
      // A new model is kept only if it works.
      ...(!error && { model: target }),
    },
  });
  changed();
  return error ? fail(explain(error)) : { success: true };
}

export async function testConnection(provider: string): Promise<ActionResult> {
  return testStored(provider);
}

export async function selectModel(
  provider: string,
  model: string,
): Promise<ActionResult> {
  return testStored(provider, String(model));
}

/** `null` goes back to Codo-managed AI. */
export async function setDefaultProvider(
  input: string | null,
): Promise<ActionResult> {
  const user = await requireUser();
  if (input !== null) {
    const { connection } = await findOwn(input);
    if (!connection) return notConnected();
    if (!isOffered(connection.provider)) return unavailable();
  }
  await db.profile.update({
    where: { id: user.id },
    data: { defaultProvider: input },
  });
  changed();
  return { success: true };
}

/** Deletes the stored key; managed AI takes over if it was the default. */
export async function disconnectProvider(input: string): Promise<ActionResult> {
  const user = await requireUser();
  const provider = providerSchema.safeParse(input);
  if (!provider.success) return notConnected();
  await db.$transaction([
    db.providerConnection.deleteMany({
      where: { userId: user.id, provider: provider.data },
    }),
    db.profile.updateMany({
      where: { id: user.id, defaultProvider: provider.data },
      data: { defaultProvider: null },
    }),
  ]);
  changed();
  return { success: true };
}
