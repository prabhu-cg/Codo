import "server-only";
import { FREE_PLAN } from "@/lib/plans";
import { db } from "@/server/db";
import { withinRateLimit } from "@/server/rate-limit";
import { GenerationError } from "./errors";

/*
 * The minimum needed so managed AI cannot be run up without bound. The full
 * entitlement service (database plans, paid tiers) replaces this later.
 */
const PENDING_WINDOW_MS = 5 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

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

/** Successes this month, plus attempts still running. Failures are free. */
const countable = (userId: string) => ({
  userId,
  createdAt: { gte: monthStart() },
  OR: [
    { status: "SUCCEEDED" as const },
    {
      status: "PENDING" as const,
      createdAt: { gt: new Date(Date.now() - PENDING_WINDOW_MS) },
    },
  ],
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
 * Protects the shared provider allowance. Checked only for requests about to
 * reach the AI, so a user who is out of quota cannot use it up.
 */
export async function checkDailyCapacity(): Promise<void> {
  const limit = positive(process.env.GENERATION_DAILY_LIMIT, 90);
  if (!(await withinRateLimit("generate:all", limit, DAY))) {
    throw new GenerationError("daily_limit");
  }
}

/**
 * Takes one unit of the allowance before calling the AI. A per-user lock makes
 * the check and the insert atomic, so parallel requests cannot overspend.
 */
export function reserveGeneration(input: {
  userId: string;
  requestId: string;
  projectId: string | null;
  prompt: string;
  language: string;
  componentId?: string;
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
