import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterAll, expect, it, vi } from "vitest";
import { pricingDraft } from "@/test/fixtures/pricing-spec";
import { react } from "./adapters/react";
import { tailwind } from "./adapters/tailwind";
import { normaliseSpec } from "./normalise";
import { type ComponentSpec, SPEC_VERSION } from "./spec";

const OUT = path.resolve("src/test/.generated-interaction");
afterAll(() => {
  cleanup();
  rmSync(OUT, { recursive: true, force: true });
});

it("generated interactions work: billing toggle and plan events", async () => {
  const spec: ComponentSpec = {
    ...normaliseSpec(pricingDraft()),
    specVersion: SPEC_VERSION,
    dependencies: [],
  };
  const [source] = react.generate(spec, { language: "ts", css: tailwind });
  mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, "PricingTable.tsx");
  writeFileSync(file, source.content);
  const { PricingTable } = await import(/* @vite-ignore */ file);

  const onSelect = vi.fn();
  render(createElement(PricingTable, { onSelect }));
  expect(screen.queryByText("$120 / year")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Annual" }));
  expect(
    screen.getByRole("button", { name: "Annual", pressed: true }),
  ).toBeTruthy();
  expect(
    screen.getByRole("button", { name: "Monthly", pressed: false }),
  ).toBeTruthy();
  expect(screen.getByText("$120 / year")).toBeTruthy();
  const annual = screen.getByRole("button", { name: "Annual" });
  const monthly = screen.getByRole("button", { name: "Monthly" });
  expect(annual.className).toContain("bg-indigo-600");
  expect(monthly.className).not.toContain("bg-indigo-600");
  fireEvent.click(screen.getByRole("button", { name: "Choose Pro" }));
  expect(onSelect).toHaveBeenCalledWith("Pro");
});
