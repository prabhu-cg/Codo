import { describe, expect, it } from "vitest";
import {
  copyName,
  projectInput,
  projectListSchema,
  projectName,
} from "./schema";

describe("project input", () => {
  it("trims names and rejects empty or long ones", () => {
    expect(projectName.parse("  Kit  ")).toBe("Kit");
    expect(projectName.safeParse("   ").success).toBe(false);
    expect(projectName.safeParse("x".repeat(81)).success).toBe(false);
  });

  it("falls back on unexpected search params", () => {
    expect(projectListSchema.parse({ sort: "owner", view: ["x"] })).toEqual({
      q: "",
      sort: "updated",
      view: "active",
    });
  });

  it("keeps a duplicated name within the limit", () => {
    expect(copyName("x".repeat(80))).toHaveLength(80);
    expect(copyName("Kit")).toBe("Kit (copy)");
  });

  it("accepts only the listed icon colours", () => {
    const input = { name: "Kit", description: "" };
    expect(projectInput.safeParse({ ...input, color: "blue" }).success).toBe(
      true,
    );
    expect(projectInput.safeParse({ ...input, color: "#fff" }).success).toBe(
      false,
    );
  });
});
