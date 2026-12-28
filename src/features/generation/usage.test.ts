// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  find: vi.fn(),
  count: vi.fn(),
  create: vi.fn(),
  within: vi.fn(),
}));
vi.mock("@/server/db", () => ({
  db: {
    $transaction: (work: (tx: unknown) => unknown) =>
      work({
        $executeRaw: async () => 0,
        generation: {
          findUnique: mocks.find,
          count: mocks.count,
          create: mocks.create,
        },
      }),
  },
}));
vi.mock("@/server/rate-limit", () => ({ withinRateLimit: mocks.within }));

const { checkDailyCapacity, checkUserRate, reserveGeneration } =
  await import("./usage");

const input = {
  userId: "alice",
  requestId: "r",
  projectId: null,
  prompt: "p",
  language: "ts",
  provider: "groq",
  model: "m",
};
/** How many are running, and how many count against the month. */
const counts = (running: number, used: number) =>
  mocks.count.mockImplementation(async ({ where }) =>
    where.mode ? used : running,
  );

beforeEach(() => {
  vi.clearAllMocks();
  mocks.find.mockResolvedValue(null);
  mocks.create.mockResolvedValue({ id: "g" });
  mocks.within.mockResolvedValue(true);
});

describe("generation limits", () => {
  it("applies the monthly allowance to managed AI only", async () => {
    counts(0, 10);
    await expect(
      reserveGeneration({ ...input, mode: "MANAGED" }),
    ).rejects.toMatchObject({ code: "quota_exceeded" });
    await expect(
      reserveGeneration({ ...input, mode: "BYOK" }),
    ).resolves.toMatchObject({ repeated: false });
  });

  it("allows two at once in either mode", async () => {
    counts(2, 0);
    for (const mode of ["MANAGED", "BYOK"] as const) {
      await expect(reserveGeneration({ ...input, mode })).rejects.toMatchObject(
        { code: "too_many_concurrent" },
      );
    }
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("limits each minute and each day, own keys per user", async () => {
    mocks.within.mockResolvedValue(false);
    await expect(checkUserRate("alice")).rejects.toMatchObject({
      code: "too_many_requests",
    });
    await expect(checkDailyCapacity("alice", "MANAGED")).rejects.toMatchObject({
      code: "daily_limit",
    });
    await expect(checkDailyCapacity("alice", "BYOK")).rejects.toMatchObject({
      code: "byok_daily_limit",
    });
    expect(mocks.within.mock.calls.map(([key]) => key)).toEqual([
      "generate:alice",
      "generate:all",
      "byok:alice",
    ]);
  });
});
