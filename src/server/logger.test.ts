import { afterEach, describe, expect, it, vi } from "vitest";
import { logger, redact } from "@/server/logger";

afterEach(() => vi.restoreAllMocks());

describe("logger", () => {
  it("redacts sensitive keys at any depth", () => {
    expect(
      redact({
        userId: "u1",
        provider: { apiKey: "sk-1", headers: [{ Authorization: "b" }] },
      }),
    ).toEqual({
      userId: "u1",
      provider: {
        apiKey: "[redacted]",
        headers: [{ Authorization: "[redacted]" }],
      },
    });
  });

  it("writes one JSON line with the event name", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    logger.error("generation.failed", { error: new Error("boom") });
    const line = JSON.parse(spy.mock.calls[0][0] as string);
    expect(line).toMatchObject({
      level: "error",
      event: "generation.failed",
      error: { message: "boom" },
    });
  });
});
