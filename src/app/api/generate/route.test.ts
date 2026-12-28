// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GenerationError } from "@/features/generation/errors";
import { pricingDraft } from "@/test/fixtures/pricing-spec";
import { AIError } from "@/server/ai/types";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  findProject: vi.fn(),
  update: vi.fn(async () => ({})),
  reserve: vi.fn(),
  daily: vi.fn(),
  generate: vi.fn(),
}));

vi.mock("@/features/auth/queries", () => ({ getUser: mocks.getUser }));
vi.mock("@/server/db", () => ({
  db: {
    project: { findFirst: mocks.findProject },
    generation: { update: mocks.update },
    $transaction: (work: (tx: unknown) => unknown) =>
      work({ generation: { update: mocks.update } }),
  },
}));
vi.mock("@/features/workbench/store", () => ({
  createFromGeneration: vi.fn(),
}));
vi.mock("@/features/generation/usage", () => ({
  checkUserRate: vi.fn(),
  checkDailyCapacity: mocks.daily,
  reserveGeneration: mocks.reserve,
}));
vi.mock("@/server/ai/gateway", () => ({
  openGateway: async () => ({
    id: "groq",
    mode: "MANAGED",
    model: "fake",
    generateStructured: mocks.generate,
    record: () => ({ provider: "groq", mode: "MANAGED", durationMs: 5 }),
  }),
}));

const { POST } = await import("./route");

const body = {
  prompt: "A pricing card with three tiers",
  framework: "react",
  language: "ts",
  css: "tailwind",
  library: "none",
  projectId: "0b6f7d1e-3c5a-4f0e-9a44-1d2b6f0c9a12",
  requestId: "0b6f7d1e-3c5a-4f0e-9a44-1d2b6f0c9a11",
};

async function post(
  change: Partial<typeof body> = {},
  origin = "http://codo.test",
) {
  const response = await POST(
    new NextRequest("http://codo.test/api/generate", {
      method: "POST",
      headers: { origin, host: "codo.test" },
      body: JSON.stringify({ ...body, ...change }),
    }),
  );
  const events = (await response.text())
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  return { status: response.status, events, last: events.at(-1) };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.findProject.mockResolvedValue({ id: body.projectId });
  mocks.getUser.mockResolvedValue({ id: "user-1" });
  mocks.reserve.mockResolvedValue({
    generation: { id: "gen-1", status: "PENDING" },
    repeated: false,
  });
  mocks.generate.mockResolvedValue({
    data: { outcome: "ok", reason: "", requirements: [], spec: pricingDraft() },
    model: "fake",
    usage: { inputTokens: 1, outputTokens: 2 },
  });
});

describe("POST /api/generate", () => {
  it("streams progress, saves the result and reports its id", async () => {
    const { events, last } = await post();
    expect(
      events.filter((e) => e.type === "stage").map((e) => e.stage),
    ).toEqual(["interpret", "validate", "generate", "build"]);
    expect(last).toEqual({ type: "done", id: "gen-1" });
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "SUCCEEDED",
          name: "PricingTable",
        }),
      }),
    );
  });

  it("refuses signed-out, cross-origin and malformed requests", async () => {
    expect((await post({}, "https://evil.test")).status).toBe(403);
    expect((await post({}, "null")).status).toBe(403);
    expect((await post({ requestId: "1" })).status).toBe(400);
    expect((await post({ projectId: "" })).status).toBe(400);
    mocks.getUser.mockResolvedValue(null);
    expect((await post()).status).toBe(401);
    expect(mocks.generate).not.toHaveBeenCalled();
  });

  it("does not spend quota on a bad prompt, stack or someone else's project", async () => {
    mocks.findProject.mockResolvedValue(null);
    expect((await post({ prompt: "hi" })).last.code).toBe("invalid_prompt");
    expect((await post({ library: "chakra" })).last.code).toBe(
      "unsupported_stack",
    );
    expect((await post()).last.message).toContain("Project not found");
    expect(mocks.findProject).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ ownerId: "user-1" }),
      }),
    );
    expect(mocks.reserve).not.toHaveBeenCalled();
  });

  it("stops at an exhausted allowance without calling the AI or using daily capacity", async () => {
    mocks.reserve.mockRejectedValue(new GenerationError("quota_exceeded"));
    expect((await post()).last.code).toBe("quota_exceeded");
    expect(mocks.daily).not.toHaveBeenCalled();
    expect(mocks.generate).not.toHaveBeenCalled();
  });

  it("marks a failed attempt so it is not counted", async () => {
    mocks.generate.mockRejectedValue(new AIError("timeout"));
    expect((await post()).last.code).toBe("timeout");
    expect(mocks.update).toHaveBeenCalledWith({
      where: { id: "gen-1" },
      // A failure is still recorded in full.
      data: {
        status: "FAILED",
        errorCode: "timeout",
        provider: "groq",
        mode: "MANAGED",
        durationMs: 5,
      },
    });
  });
});
