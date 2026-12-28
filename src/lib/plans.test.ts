import { describe, expect, it } from "vitest";
import { FREE_PLAN, formatPrice, PLANS } from "@/lib/plans";

describe("plans", () => {
  it("matches the brief's prices and allowances", () => {
    expect(
      PLANS.map((p) => [p.name, p.priceInr, p.managedGenerations]),
    ).toEqual([
      ["Free", 0, 10],
      ["Starter", 499, 100],
      ["Pro", 999, 300],
      ["Studio", 1999, 800],
    ]);
    expect(FREE_PLAN.name).toBe("Free");
  });

  it("formats rupees", () => {
    expect(formatPrice(1999)).toBe("₹1,999");
  });
});
