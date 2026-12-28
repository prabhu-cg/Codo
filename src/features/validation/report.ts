import { z } from "zod";

/* Shared by the server checks, the preview checks and the screen. */
export type CheckStatus = "passed" | "failed" | "skipped";

export type Check = {
  id:
    | "syntax"
    | "imports"
    | "types"
    | "build"
    | "renders"
    | "accessibility"
    | "responsive";
  label: string;
  status: CheckStatus;
  detail: string;
};

export const ALL_CHECKS = [
  "syntax",
  "imports",
  "types",
  "build",
  "renders",
  "accessibility",
  "responsive",
] as const satisfies readonly Check["id"][];

/** Only when every check ran and passed. */
export const isProductionReady = (checks: Check[]) =>
  ALL_CHECKS.every((id) =>
    checks.some((c) => c.id === id && c.status === "passed"),
  ) && checks.every((c) => c.status === "passed");

export const checkSchema = z.strictObject({
  id: z.enum(ALL_CHECKS),
  label: z.string().max(100),
  status: z.enum(["passed", "failed", "skipped"]),
  detail: z.string().max(3000),
});

export const reportText = (checks: Check[]) =>
  [
    isProductionReady(checks)
      ? "Production-ready: all applicable checks passed."
      : "Not production-ready.",
    "",
    ...checks.map(
      (c) => `- ${c.label}: ${c.status}${c.detail ? ` (${c.detail})` : ""}`,
    ),
  ].join("\n");
