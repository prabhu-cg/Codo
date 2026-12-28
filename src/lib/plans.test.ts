import { describe, expect, it } from "vitest";
import { FREE_PLAN, formatPrice, PLANS } from "@/lib/plans";

describe("plans", () => {
  it("matches the brief's prices and allowances", () => {
    expect(PLANS.map((p) => [p.name, p.price, p.managedGenerations])).toEqual([
      ["Free", 0, 10],
      ["Starter", 5, 100],
      ["Pro", 10, 300],
      ["Studio", 19, 800],
    ]);
    expect(FREE_PLAN.name).toBe("Free");
  });

  it("formats pounds", () => {
    expect(formatPrice(0)).toBe("£0");
    expect(formatPrice(19)).toBe("£19");
  });
});
