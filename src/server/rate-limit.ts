import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { db } from "@/server/db";

/** A short, non-reversible handle for the caller's address. */
export async function clientFingerprint(): Promise<string> {
  const h = await headers();
  const ip =
    h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
  return createHash("sha256").update(ip.trim()).digest("hex").slice(0, 32);
}

/**
 * Counts one hit and says whether it is within `limit` per window. The upsert
 * is a single statement, so concurrent requests cannot both slip under.
 */
export async function withinRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<boolean> {
  const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs);
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO rate_limits (key, "windowStart", count)
    VALUES (${key}, ${windowStart}, 1)
    ON CONFLICT (key, "windowStart")
    DO UPDATE SET count = rate_limits.count + 1
    RETURNING count`;
  return rows[0].count <= limit;
}
