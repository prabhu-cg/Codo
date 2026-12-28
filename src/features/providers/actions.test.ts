// @vitest-environment node
import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { open } from "@/server/ai/credentials";
import { AIError } from "@/server/ai/types";

type Row = Record<string, string | number | Date> & {
  userId: string;
  provider: string;
};

/** A tiny stand-in that really filters, so a wrong user ID would show. */
const store = vi.hoisted(() => ({
  user: "alice",
  rows: [] as Record<string, unknown>[],
  defaults: {} as Record<string, string | null>,
  allowed: true,
  check: vi.fn(async () => {}),
}));
const matches = (where: object) => (row: object) =>
  Object.entries(where).every(([k, v]) => (row as never)[k] === v);

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/features/auth/queries", () => ({
  requireUser: async () => ({ id: store.user }),
}));
vi.mock("@/server/rate-limit", () => ({
  withinRateLimit: async () => store.allowed,
}));
vi.mock("@/server/ai", () => ({
  createProvider: () => ({ checkAccess: store.check }),
}));
vi.mock("@/server/db", () => ({
  db: {
    providerConnection: {
      upsert: async ({ create, update }: { create: Row; update: object }) => {
        const found = store.rows.find(
          matches({ userId: create.userId, provider: create.provider }),
        );
        if (found) Object.assign(found, update);
        else store.rows.push(create);
      },
      findUnique: async ({ where }: { where: { userId_provider: object } }) =>
        store.rows.find(matches(where.userId_provider)) ?? null,
      findMany: async ({ where, select }: { where: object; select: object }) =>
        store.rows
          .filter(matches(where))
          .map((row) =>
            Object.fromEntries(Object.keys(select).map((k) => [k, row[k]])),
          ),
      updateMany: async ({ where, data }: { where: object; data: object }) => {
        store.rows
          .filter(matches(where))
          .forEach((r) => Object.assign(r, data));
      },
      deleteMany: async ({ where }: { where: object }) => {
        store.rows = store.rows.filter((r) => !matches(where)(r));
      },
    },
    profile: {
      findUnique: async ({ where }: { where: { id: string } }) => ({
        defaultProvider: store.defaults[where.id] ?? null,
      }),
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: { defaultProvider: string | null };
      }) => {
        store.defaults[where.id] = data.defaultProvider;
      },
      updateMany: async ({
        where,
      }: {
        where: { id: string; defaultProvider: string };
      }) => {
        if (store.defaults[where.id] === where.defaultProvider)
          store.defaults[where.id] = null;
      },
    },
    $transaction: (work: Promise<unknown>[]) => Promise.all(work),
  },
}));

const actions = await import("./actions");
const { listConnections } = await import("./queries");

const KEY = "gsk_alice_super_secret_0001";
const connect = (apiKey = KEY) =>
  actions.connectProvider({
    provider: "groq",
    apiKey,
    model: "openai/gpt-oss-120b",
  });

beforeEach(() => {
  vi.stubEnv("AI_ENCRYPTION_KEYS", `1:${randomBytes(32).toString("base64")}`);
  Object.assign(store, {
    user: "alice",
    rows: [],
    defaults: {},
    allowed: true,
  });
  store.check.mockReset();
});

describe("provider connections", () => {
  it("stores only ciphertext and returns only a masked view", async () => {
    await expect(connect()).resolves.toEqual({ success: true });
    expect(JSON.stringify(store.rows)).not.toContain(KEY);
    const row = store.rows[0] as never;
    expect(open(row, "alice:groq")).toBe(KEY);

    const view = await listConnections();
    expect(view.connections[0].last4).toBe("0001");
    expect(JSON.stringify(view)).not.toMatch(/super_secret|ciphertext|"iv"/);
  });

  it("replaces a key, and keeps none that the provider rejects", async () => {
    await connect();
    await connect("gsk_alice_replacement_0002");
    expect(store.rows).toHaveLength(1);
    expect(store.rows[0].last4).toBe("0002");

    store.check.mockRejectedValue(new AIError("invalid_key"));
    const result = await connect("gsk_alice_wrong_key_0003");
    expect(result).toEqual({
      success: false,
      error: "The provider rejected this key.",
    });
    expect(store.rows[0].last4).toBe("0002");
  });

  it("keeps one user's connection out of another's reach", async () => {
    await connect();
    await actions.setDefaultProvider("groq");
    const before = JSON.stringify(store.rows);

    store.user = "bob";
    expect((await listConnections()).connections).toEqual([]);
    for (const attempt of [
      actions.testConnection("groq"),
      actions.selectModel("groq", "openai/gpt-oss-120b"),
      actions.setDefaultProvider("groq"),
    ]) {
      expect(await attempt).toMatchObject({ success: false });
    }
    await actions.disconnectProvider("groq");
    expect(JSON.stringify(store.rows)).toBe(before);
    expect(store.defaults).toEqual({ alice: "groq" });
  });

  it("disconnects the default back to managed AI", async () => {
    await connect();
    await actions.setDefaultProvider("groq");
    await actions.disconnectProvider("groq");
    expect(store.rows).toEqual([]);
    expect(store.defaults.alice).toBeNull();
  });

  it("limits connection tests and offers only tested providers and models", async () => {
    store.allowed = false;
    expect(await connect()).toMatchObject({
      error: expect.stringContaining("Too many"),
    });
    store.allowed = true;
    for (const input of [
      { provider: "openai" as const, apiKey: KEY, model: "gpt-6-luna" },
      { provider: "groq" as const, apiKey: KEY, model: "made-up" },
      { provider: "groq" as const, apiKey: "short", model: "x" },
      { provider: "groq" as const, apiKey: `${KEY}\nx: y`, model: "x" },
    ]) {
      expect(await actions.connectProvider(input)).toMatchObject({
        success: false,
      });
    }
    expect(store.check).not.toHaveBeenCalled();
    expect(store.rows).toEqual([]);
  });
});
