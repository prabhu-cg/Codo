// @vitest-environment node
import { randomBytes } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { currentKeyVersion, open, seal } from "./credentials";

const one = randomBytes(32).toString("base64");
const two = randomBytes(32).toString("base64");
const secret = "gsk_test_1234567890abcdef";

beforeEach(() => vi.stubEnv("AI_ENCRYPTION_KEYS", `1:${one}`));
afterEach(() => vi.unstubAllEnvs());

describe("credential encryption", () => {
  it("round-trips without storing the key, with a fresh IV each time", () => {
    const a = seal(secret, "u:groq");
    const b = seal(secret, "u:groq");
    expect(open(a, "u:groq")).toBe(secret);
    expect(JSON.stringify(a)).not.toContain("gsk_");
    expect(Buffer.from(a.ciphertext, "base64").toString()).not.toBe(secret);
    expect(a.iv).not.toBe(b.iv);
    expect(a.ciphertext).not.toBe(b.ciphertext);
  });

  it("refuses another owner, another provider and tampering", () => {
    const sealed = seal(secret, "u:groq");
    expect(() => open(sealed, "other:groq")).toThrow();
    expect(() => open(sealed, "u:openai")).toThrow();
    const bytes = Buffer.from(sealed.ciphertext, "base64");
    bytes[0] ^= 1;
    expect(() =>
      open({ ...sealed, ciphertext: bytes.toString("base64") }, "u:groq"),
    ).toThrow();
    expect(() => open({ ...sealed, tag: "AAAA" }, "u:groq")).toThrow();
  });

  it("rotates: old versions still read, the newest writes", () => {
    const old = seal(secret, "u:groq");
    vi.stubEnv("AI_ENCRYPTION_KEYS", `2:${two},1:${one}`);
    expect(currentKeyVersion()).toBe(2);
    expect(open(old, "u:groq")).toBe(secret);
    const rotated = seal(open(old, "u:groq"), "u:groq");
    expect(rotated.keyVersion).toBe(2);
    vi.stubEnv("AI_ENCRYPTION_KEYS", `2:${two}`);
    expect(open(rotated, "u:groq")).toBe(secret);
    expect(() => open(old, "u:groq")).toThrow("version 1");
  });

  it("does not quote a malformed setting", () => {
    vi.stubEnv("AI_ENCRYPTION_KEYS", "1:tooshort");
    expect(() => seal(secret, "u:groq")).toThrow(
      /^AI_ENCRYPTION_KEYS is malformed$/,
    );
    vi.stubEnv("AI_ENCRYPTION_KEYS", "");
    expect(() => seal(secret, "u:groq")).toThrow("not set");
  });
});
