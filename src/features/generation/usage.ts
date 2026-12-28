import "server-only";
import { FREE_PLAN } from "@/lib/plans";
import type { AIMode } from "@/server/ai/gateway";
import { db } from "@/server/db";
import { withinRateLimit } from "@/server/rate-limit";
import { GenerationError } from "./errors";

/*
 * The minimum needed so AI use cannot be run up without bound. The full
 * entitlement service (database plans, paid tiers) replaces this later.
 * Managed AI counts against the monthly allowance. A user's own key does not,
 * but it still uses Codo's servers, so it has its own daily limit.
 */
const PENDING_WINDOW_MS = 5 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;
const CONCURRENT_LIMIT = 2;

const positive = (value: string | undefined, fallback: number) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

export const monthlyLimit = () =>
  positive(process.env.GENERATION_MONTHLY_LIMIT, FREE_PLAN.managedGenerations);

const monthStart = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
};

/** Attempts that have not finished and are not stale. */
const running = () => ({
  status: "PENDING" as const,
  createdAt: { gt: new Date(Date.now() - PENDING_WINDOW_MS) },
});

/** Managed successes this month, plus attempts running. Failures are free. */
const countable = (userId: string) => ({
  userId,
  mode: "MANAGED" as const,
  createdAt: { gte: monthStart() },
  OR: [{ status: "SUCCEEDED" as const }, running()],
});

export function countUsage(userId: string): Promise<number> {
  return db.generation.count({ where: countable(userId) });
}

export async function checkUserRate(userId: string): Promise<void> {
  if (!(await withinRateLimit(`generate:${userId}`, 5, 60_000))) {
    throw new GenerationError("too_many_requests");
  }
}

/**
 * Managed: protects the shared provider allowance. Own key: protects Codo's
 * servers. Checked only for requests about to reach the AI, so a user who is
 * out of quota cannot use it up.
 */
export async function checkDailyCapacity(
  userId: string,
  mode: AIMode,
): Promise<void> {
  const [key, limit] =
    mode === "MANAGED"
      ? ["generate:all", positive(process.env.GENERATION_DAILY_LIMIT, 90)]
      : [`byok:${userId}`, positive(process.env.BYOK_DAILY_LIMIT, 100)];
  if (!(await withinRateLimit(key, limit, DAY))) {
    throw new GenerationError(
      mode === "MANAGED" ? "daily_limit" : "byok_daily_limit",
    );
  }
}

/**
 * Takes a place before calling the AI: one unit of the allowance when managed,
 * and one of the user's concurrent slots always. A per-user lock makes the
 * checks and the insert atomic, so parallel requests cannot overspend.
 */
export function reserveGeneration(input: {
  userId: string;
  requestId: string;
  projectId: string | null;
  prompt: string;
  language: string;
  componentId?: string;
  mode: AIMode;
  provider: string;
  model: string;
}) {
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${input.userId}))`;
    const existing = await tx.generation.findUnique({
      where: {
        userId_requestId: { userId: input.userId, requestId: input.requestId },
      },
    });
    if (existing) return { generation: existing, repeated: true };
    if (
      (await tx.generation.count({
        where: { userId: input.userId, ...running() },
      })) >= CONCURRENT_LIMIT
    ) {
      throw new GenerationError("too_many_concurrent");
    }
    if (
      input.mode === "MANAGED" &&
      (await tx.generation.count({ where: countable(input.userId) })) >=
        monthlyLimit()
    ) {
      throw new GenerationError("quota_exceeded");
    }
    return {
      generation: await tx.generation.create({ data: input }),
      repeated: false,
    };
  });
}
