// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { PROVIDER_IDS, PROVIDERS } from "@/lib/ai-catalog";
import { createProvider } from "./index";

const HOSTS = {
  groq: "api.groq.com",
  openai: "api.openai.com",
  anthropic: "api.anthropic.com",
};
const KEY = "sk-test-secret-0123456789";

const request = () => ({
  system: "s",
  user: "u",
  schemaName: "n",
  schema: { type: "object" },
  signal: new AbortController().signal,
});

function stub(handler: (url: string) => Response) {
  const calls: { url: string; headers: Headers; body: string }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL, init?: RequestInit) => {
      calls.push({
        url: String(input),
        headers: new Headers(init?.headers),
        body: String(init?.body ?? ""),
      });
      return handler(String(input));
    }),
  );
  return calls;
}

const reply = (id: string, text: string, stop?: string) =>
  id === "anthropic"
    ? Response.json({
        id: "msg",
        type: "message",
        role: "assistant",
        model: "served",
        content: [{ type: "text", text }],
        stop_reason: stop ?? "end_turn",
        usage: { input_tokens: 3, output_tokens: 4 },
      })
    : Response.json({
        model: "served",
        choices: [
          { finish_reason: stop ?? "stop", message: { content: text } },
        ],
        usage: { prompt_tokens: 3, completion_tokens: 4 },
      });

afterEach(() => vi.unstubAllGlobals());

describe.each(PROVIDER_IDS)("%s adapter", (id) => {
  const model = PROVIDERS[id].models[0].id;
  const make = () => createProvider(id, KEY, model);

  it("sends the key only to its own provider and returns neutral data", async () => {
    const calls = stub(() => reply(id, '{"a":1}'));
    await expect(make().generateStructured(request())).resolves.toEqual({
      data: { a: 1 },
      model: "served",
      usage: { inputTokens: 3, outputTokens: 4 },
    });
    expect(calls).toHaveLength(1);
    expect(new URL(calls[0].url).host).toBe(HOSTS[id]);
    expect(
      calls[0].headers.get("authorization") ??
        calls[0].headers.get("x-api-key"),
    ).toContain(KEY);
    expect(calls[0].body).toContain(model);
    expect(calls[0].body).toContain("json_schema");
    expect(calls[0].body).not.toContain(KEY);
  });

  it("checks a key without generating", async () => {
    const calls = stub(() =>
      id === "anthropic"
        ? Response.json({ id: model, type: "model" })
        : Response.json({ data: [{ id: model }] }),
    );
    await make().checkAccess(new AbortController().signal);
    expect(calls[0].url).toContain("/models");
    expect(calls[0].body).toBe("");
  });

  it.each([
    [401, "invalid_key"],
    [404, "model_unavailable"],
    [429, "rate_limited"],
    [500, "provider_error"],
  ])("maps HTTP %i without leaking the key", async (status, code) => {
    stub(
      () =>
        new Response(
          JSON.stringify({ error: { type: "x", message: `bad ${KEY}` } }),
          {
            status,
            headers: {
              "content-type": "application/json",
              "retry-after": "0",
            },
          },
        ),
    );
    for (const work of [
      () => make().generateStructured(request()),
      () => make().checkAccess(new AbortController().signal),
    ]) {
      const error = await work().catch((e) => e);
      expect(error).toMatchObject({ name: "AIError", code });
      expect(
        JSON.stringify([error.detail, error.message, error.stack]),
      ).not.toContain(KEY);
    }
  });

  it("rejects a cut-off or non-JSON reply", async () => {
    stub(() =>
      reply(id, '{"a":', id === "anthropic" ? "max_tokens" : "length"),
    );
    await expect(make().generateStructured(request())).rejects.toMatchObject({
      code: "incomplete_output",
    });
    stub(() => reply(id, "hello"));
    await expect(make().generateStructured(request())).rejects.toMatchObject({
      code: "incomplete_output",
    });
  });
});
