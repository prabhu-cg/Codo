import type { DraftSpec } from "@/features/generation/spec";
import type { Values } from "./schema";

/** The specification with the chosen values as its new defaults. */
export function applyValues(spec: DraftSpec, values: Values): DraftSpec {
  return {
    ...spec,
    props: spec.props.map((p) =>
      p.type !== "event" && Object.hasOwn(values, p.name)
        ? { ...p, defaultJson: JSON.stringify(values[p.name]) }
        : p,
    ),
    variants: spec.variants.map((v) => {
      const chosen = values[v.name];
      return typeof chosen === "string" ? { ...v, default: chosen } : v;
    }),
  };
}
