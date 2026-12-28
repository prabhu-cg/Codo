import type { ComponentSpec } from "@/features/generation/spec";
import type { RenderMessage } from "./protocol";
import type { Values } from "./schema";

export const STATES = [
  "default",
  "hover",
  "focus",
  "active",
  "disabled",
  "loading",
  "error",
  "success",
  "empty",
  "selected",
] as const;
export type StateKey = (typeof STATES)[number];

const CONTROLS = new Set(["button", "a", "input", "textarea"]);
const named = (state: string, name: string) =>
  new RegExp(`^(is|has)?${state}$`, "i").test(name);

/** Rewrites one useState starting value. No match leaves the code alone. */
export function withInitialState(
  code: string,
  name: string,
  value: unknown,
): string {
  const call = new RegExp(
    `(const \\[\\s*${name}\\s*,\\s*\\w+\\s*\\]\\s*=\\s*useState(?:<[^()=]*>)?\\()[^;]*?(\\);)`,
  );
  return code.replace(
    call,
    (_, open, close) => `${open}${JSON.stringify(value)}${close}`,
  );
}

/**
 * The on/off props the state buttons control, such as "loading" and "error",
 * each switched off. They are moments, not settings, so they have one control
 * and are never saved as on by default.
 */
export function restingValues(spec: ComponentSpec): Record<string, false> {
  return Object.fromEntries(
    spec.props
      .filter(
        (p) => p.type === "boolean" && STATES.some((s) => named(s, p.name)),
      )
      .map((p) => [p.name, false as const]),
  );
}

type Shown = Pick<RenderMessage, "force" | "code"> & { values: Values };

/**
 * What the preview needs to show a state, or null when this component has no
 * such state. Pseudo-states are forced; the others use what the component
 * declares.
 */
export function showState(
  state: StateKey,
  spec: ComponentSpec,
  { code, values }: { code: string; values: Values },
): Shown | null {
  const shown: Shown = {
    code,
    values: { ...values, ...restingValues(spec) },
    force: null,
  };
  const hasControl = spec.elements.some((e) => CONTROLS.has(e.tag));
  if (state === "default") return shown;
  if (state === "hover" || state === "focus" || state === "active")
    return hasControl ? { ...shown, force: state } : null;

  let applies = false;
  if (state === "empty") {
    for (const prop of spec.props.filter((p) => p.type === "list")) {
      shown.values[prop.name] = [];
      applies = true;
    }
  }
  if (state === "disabled" && hasControl) {
    shown.force = "disabled";
    applies = true;
  }
  for (const prop of spec.props) {
    if (prop.type === "boolean" && named(state, prop.name)) {
      shown.values[prop.name] = true;
      applies = true;
    }
    if (
      state === "error" &&
      prop.type === "string" &&
      /^error(message|text)?$/i.test(prop.name)
    ) {
      // The reader's own message, or the default, is what they want to see.
      const written = values[prop.name] ?? JSON.parse(prop.defaultJson);
      shown.values[prop.name] = written || "Something went wrong.";
      applies = true;
    }
  }
  for (const s of spec.states) {
    if (s.type === "boolean" && named(state, s.name)) {
      shown.code = withInitialState(shown.code, s.name, true);
      applies = true;
    }
  }
  for (const variant of spec.variants) {
    const option = variant.options.find((o) => named(state, o));
    if (option) {
      shown.values[variant.name] = option;
      applies = true;
    }
  }
  return applies ? shown : null;
}
