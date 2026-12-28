import { z } from "zod";
import type { ComponentSpec } from "@/features/generation/spec";

export const MAX_CODE = 60_000;
export const MAX_VERSIONS = 200;

export const valuesSchema = z
  .record(z.string().max(60), z.json())
  .refine(
    (v) => JSON.stringify(v).length <= 30_000,
    "Those values are too big.",
  );

export const snapshotSchema = z.strictObject({
  code: z.string().max(MAX_CODE, "That file is too long to save."),
  values: valuesSchema,
});
export type Values = z.infer<typeof valuesSchema>;
export type Snapshot = z.infer<typeof snapshotSchema>;

export type VersionSource = "GENERATED" | "REFINED" | "EDITED";

export type VersionMeta = {
  number: number;
  source: VersionSource;
  label: string;
  createdAt: string;
};

export type Version = VersionMeta &
  Snapshot & {
    spec: ComponentSpec;
    readme: string;
    requirements: string[];
    handEdited: boolean;
    baseNumber: number;
  };

export type WorkbenchState = {
  id: string;
  name: string;
  language: "ts" | "js";
  css: string;
  library: string;
  prompt: string;
  project: { id: string; name: string } | null;
  currentNumber: number;
  revision: number;
  draft: Snapshot | null;
  current: Version;
  /** Codo would now build this version differently. */
  outdated: boolean;
  versions: VersionMeta[];
};
