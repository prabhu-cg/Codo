import { z } from "zod";
import { CATEGORIES } from "./registry";

/*
 * What a future custom integration (CSS framework, component library or design
 * system) may describe. It is data only: no code, install command or remote URL
 * is read from it, and nothing here installs or executes anything. Using one
 * will need an adapter written and tested in this repository.
 */
export const MATURITY = {
  verified:
    "Verified: generated code is type-checked, rendered and bundled in tests.",
  partial: "Partial: some components or states are untested.",
  unverified: "Unverified: not tested by Codo.",
} as const;

const packageName = z
  .string()
  .max(100)
  .regex(/^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/);

export const integrationSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  kind: z.enum(["css", "library", "design-system"]),
  name: z.string().min(1).max(60),
  version: z.string().max(40),
  maturity: z.enum(["verified", "partial", "unverified"]),
  packages: z.record(packageName, z.string().max(40)),
  tokens: z.record(z.string().max(60), z.string().max(100)).default({}),
});
export type Integration = z.infer<typeof integrationSchema>;

/** The built-in choices, in the same shape. */
export const builtIn = (): Pick<Integration, "id" | "kind" | "maturity">[] =>
  (["css", "library"] as const).flatMap((kind) =>
    CATEGORIES[kind].options
      .filter((o) => o.id !== "none")
      .map((o) => ({ id: o.id, kind, maturity: o.maturity })),
  );
