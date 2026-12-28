import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { SHOWCASE } from "./sources";

it("shows exactly the source that runs", () => {
  for (const item of SHOWCASE) {
    const file = path.resolve("src/features/showcase/generated", item.path);
    expect(item.code).toBe(readFileSync(file, "utf8"));
  }
});
