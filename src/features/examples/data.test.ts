import { describe, expect, it } from "vitest";
import { EXAMPLES, filterExamples, findExample } from "./data";

describe("examples", () => {
  it("covers each category once", () => {
    expect(new Set(EXAMPLES.map((e) => e.category)).size).toBe(12);
  });

  it("filters by text and category together", () => {
    expect(filterExamples("sort", "All").map((e) => e.slug)).toEqual([
      "tables",
    ]);
    expect(filterExamples("sort", "Cards")).toEqual([]);
  });

  it("ignores unknown slugs", () => {
    expect(findExample("../etc")).toBeUndefined();
  });
});
