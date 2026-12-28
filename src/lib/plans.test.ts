import { describe, expect, it } from "vitest";
import { FREE_PLAN, currencyFor, formatPrice, PLANS } from "@/lib/plans";

describe("plans", () => {
  it("matches the brief's prices and allowances", () => {
    expect(
      PLANS.map((p) => [p.name, p.price.INR, p.managedGenerations]),
    ).toEqual([
      ["Free", 0, 10],
      ["Starter", 499, 100],
      ["Pro", 999, 300],
      ["Studio", 1999, 800],
    ]);
    expect(FREE_PLAN.name).toBe("Free");
  });

  it("formats rupees", () => {
    expect(formatPrice(1999, "INR")).toBe("₹1,999");
    expect(formatPrice(19, "GBP")).toBe("£19");
  });
});

it("shows rupees only to visitors in India", () => {
  expect(currencyFor("IN")).toBe("INR");
  expect(currencyFor("GB")).toBe("GBP");
  expect(currencyFor(null)).toBe("GBP");
  expect(PLANS.map((p) => p.price.GBP)).toEqual([0, 5, 10, 19]);
});
