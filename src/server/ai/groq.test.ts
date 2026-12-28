// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { createGroqProvider } from "./groq";

const request = {
  system: "s",
  user: "u",
  schemaName: "n",
  schema: {},
  signal: new AbortController().signal,
};
const reply = (content: string | null, finish = "stop") =>
  Response.json({
    model: "m",
    choices: [{ finish_reason: finish, message: { content } }],
    usage: { prompt_tokens: 3, completion_tokens: 4 },
  });

afterEach(() => vi.unstubAllGlobals());

const run = (response: Response | Error) => {
  const fetch = vi.fn(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  vi.stubGlobal("fetch", fetch);
  return {
    fetch,
    result: createGroqProvider("test-key").generateStructured(request),
  };
};

describe("Groq provider", () => {
  it("returns parsed data and usage in provider-neutral form", async () => {
    const { fetch, result } = run(reply('{"a":1}'));
    await expect(result).resolves.toEqual({
      data: { a: 1 },
      model: "m",
      usage: { inputTokens: 3, outputTokens: 4 },
    });
    expect(fetch).toHaveBeenCalledWith(
      "https://api.groq.com/openai/v1/chat/completions",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("hands back a near miss that Groq refused, for our own validation", async () => {
    const error = {
      code: "json_validate_failed",
      failed_generation: '{"a":1}',
    };
    await expect(
      run(Response.json({ error }, { status: 400 })).result,
    ).resolves.toMatchObject({ data: { a: 1 } });
  });

  it.each([
    ["429", new Response("{}", { status: 429 }), "rate_limited"],
    ["server error", new Response("oops", { status: 500 }), "provider_error"],
    [
      "bad key",
      new Response(
        '{"error":{"code":"invalid_api_key","message":"test-key"}}',
        { status: 401 },
      ),
      "provider_error",
    ],
    [
      "unfinished JSON",
      new Response('{"error":{"code":"json_validate_failed"}}', {
        status: 400,
      }),
      "incomplete_output",
    ],
    ["cut-off reply", reply('{"a":', "length"), "incomplete_output"],
    ["non-JSON reply", reply("hello"), "incomplete_output"],
    ["unexpected shape", Response.json({}), "provider_error"],
    ["network failure", new Error("boom"), "provider_error"],
  ])(
    "maps %s to a typed error without leaking the key",
    async (_, response, code) => {
      const error = await run(response).result.catch((e) => e);
      expect(error).toMatchObject({ name: "AIError", code });
      expect(JSON.stringify([error.detail, error.message])).not.toContain(
        "test-key",
      );
    },
  );
});
