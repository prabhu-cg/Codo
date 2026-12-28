// @vitest-environment node
import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { seal } from "./credentials";
import { AIError } from "./types";

const mocks = vi.hoisted(() => ({
  profile: vi.fn(),
  connection: vi.fn(),
  update: vi.fn(async () => ({})),
  create: vi.fn(),
  generate: vi.fn(),
}));

vi.mock("@/server/db", () => ({
  db: {
    profile: { findUnique: mocks.profile },
    providerConnection: {
      findUnique: mocks.connection,
      updateMany: mocks.update,
    },
  },
}));
vi.mock("./index", () => ({
  createProvider: (...args: unknown[]) => {
    mocks.create(...args);
    return { id: args[0], generateStructured: mocks.generate };
  },
}));

const { openGateway } = await import("./gateway");

const request = {
  system: "s",
  user: "u",
  schemaName: "n",
  schema: {},
  signal: new AbortController().signal,
};
const reply = {
  data: {},
  model: "openai/gpt-oss-120b",
  usage: { inputTokens: 1_000_000, outputTokens: 1_000_000 },
};

const stored = () => ({
  userId: "alice",
  provider: "groq",
  model: "openai/gpt-oss-120b",
  ...seal("gsk_alice_secret_key", "alice:groq"),
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("AI_ENCRYPTION_KEYS", `1:${randomBytes(32).toString("base64")}`);
  vi.stubEnv("GROQ_API_KEY", "gsk_codo_managed_key");
  vi.stubEnv("GROQ_MODEL", "");
  mocks.profile.mockResolvedValue({ defaultProvider: null });
  mocks.generate.mockResolvedValue(reply);
});

describe("AI gateway", () => {
  it("uses Codo's key in managed mode", async () => {
    const gateway = await openGateway("alice");
    expect(gateway.mode).toBe("MANAGED");
    expect(mocks.create).toHaveBeenCalledWith(
      "groq",
      "gsk_codo_managed_key",
      "openai/gpt-oss-120b",
    );
    expect(mocks.connection).not.toHaveBeenCalled();
  });

  it("uses the signed-in user's own key and records usage and cost", async () => {
    mocks.profile.mockResolvedValue({ defaultProvider: "groq" });
    mocks.connection.mockResolvedValue(stored());
    const gateway = await openGateway("alice");
    expect(mocks.connection).toHaveBeenCalledWith({
      where: { userId_provider: { userId: "alice", provider: "groq" } },
    });
    expect(mocks.create).toHaveBeenCalledWith(
      "groq",
      "gsk_alice_secret_key",
      "openai/gpt-oss-120b",
    );
    await gateway.generateStructured(request);
    await gateway.generateStructured(request);
    const record = gateway.record();
    expect(record).toMatchObject({
      provider: "groq",
      mode: "BYOK",
      model: "openai/gpt-oss-120b",
      inputTokens: 2_000_000,
      outputTokens: 2_000_000,
    });
    expect(record.costUsd).toBeCloseTo(2.08);
    expect(JSON.stringify(record)).not.toContain("secret");
  });

  it("will not open a ciphertext copied from another user", async () => {
    mocks.profile.mockResolvedValue({ defaultProvider: "groq" });
    mocks.connection.mockResolvedValue({ ...stored(), userId: "mallory" });
    await expect(openGateway("mallory")).rejects.toMatchObject({
      code: "invalid_key",
      byok: true,
    });
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("never falls back to managed AI when a chosen provider is unusable", async () => {
    mocks.profile.mockResolvedValue({ defaultProvider: "groq" });
    mocks.connection.mockResolvedValue(null);
    await expect(openGateway("alice")).rejects.toMatchObject({
      code: "not_configured",
    });
    // Not offered until its live test has passed.
    mocks.profile.mockResolvedValue({ defaultProvider: "openai" });
    mocks.connection.mockResolvedValue({
      ...stored(),
      provider: "openai",
      model: "gpt-6-luna",
    });
    await expect(openGateway("alice")).rejects.toMatchObject({
      code: "model_unavailable",
    });
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("marks a rejected key, and says the error was the user's provider", async () => {
    mocks.profile.mockResolvedValue({ defaultProvider: "groq" });
    mocks.connection.mockResolvedValue(stored());
    mocks.generate.mockRejectedValue(new AIError("invalid_key"));
    const gateway = await openGateway("alice");
    await expect(gateway.generateStructured(request)).rejects.toMatchObject({
      byok: true,
    });
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ userId: "alice", provider: "groq" }),
        data: expect.objectContaining({ status: "invalid_key" }),
      }),
    );
  });
});
