import { type DraftSpec, STYLES } from "./spec";

const KNOWN_STYLES = new Set<unknown>(STYLES);
type Loose = Record<string, unknown>;
const isObject = (v: unknown): v is Loose =>
  v !== null && typeof v === "object" && !Array.isArray(v);
const known = (v: unknown) =>
  Array.isArray(v) ? v.filter((s) => KNOWN_STYLES.has(s)) : v;

/** "\"monthly\"" -> "monthly": models sometimes quote plain values twice. */
const unquote = (v: unknown) =>
  typeof v === "string" && /^"[^"{}]*"$/.test(v) ? v.slice(1, -1) : v;
const unquoteValue = (v: unknown) =>
  isObject(v) ? { ...v, value: unquote(v.value) } : v;

/**
 * Fixes slips that cannot change what a component does, before the strict
 * schema runs: omitted empty values and invented style names. Everything else
 * is left for validation to reject.
 */
export function tidyDraft(reply: unknown): unknown {
  if (!isObject(reply) || !isObject(reply.spec)) return reply;
  const spec: Loose = {
    interactions: [],
    responsive: [],
    accessibility: [],
    keyboard: [],
    validationRequirements: [],
    ...reply.spec,
  };
  if (Array.isArray(spec.elements))
    spec.elements = spec.elements.map(tidyElement);
  return { ...reply, spec };
}

function tidyElement(element: unknown): unknown {
  if (!isObject(element)) return element;
  const full: Loose = {
    text: null,
    repeat: null,
    showIf: null,
    onClick: null,
    bind: null,
    attributes: [],
    style: [],
    styleWhen: [],
    ...element,
  };
  full.style = known(full.style);
  full.onClick = unquoteValue(full.onClick);
  full.showIf = unquoteValue(full.showIf);
  if (Array.isArray(full.styleWhen)) {
    full.styleWhen = full.styleWhen.map((w) =>
      isObject(w)
        ? { ...w, when: unquoteValue(w.when), style: known(w.style) }
        : w,
    );
  }
  return full;
}

/** The same forgiveness for a refinement's list of changes. */
export function tidyChanges(reply: unknown): unknown {
  if (!isObject(reply) || !isObject(reply.changes)) return reply;
  const changes: Loose = {
    elements: [],
    removeElements: [],
    props: [],
    removeProps: [],
    variants: [],
    removeVariants: [],
    states: [],
    removeStates: [],
    tokens: null,
    accessibility: [],
    keyboard: [],
    responsive: [],
    interactions: [],
    ...reply.changes,
  };
  if (Array.isArray(changes.elements)) {
    changes.elements = changes.elements.map((entry) =>
      isObject(entry)
        ? { after: entry.after ?? null, element: tidyElement(entry.element) }
        : entry,
    );
  }
  return { requirements: [], reason: "", ...reply, changes };
}

const words = (value: string): string[] =>
  value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);

const capitalise = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

export function pascalCase(value: string): string {
  const name = words(value)
    .map((w) => capitalise(w.toLowerCase()))
    .join("");
  return /^[A-Za-z]/.test(name) ? name : `Component${name}`;
}

/** Names that would shadow something the generated component relies on. */
const RESERVED_COMPONENT = new Set([
  "Component",
  "Props",
  "Item",
  "React",
  "Fragment",
  "Object",
  "String",
  "Number",
  "Boolean",
  "Array",
]);

export function componentName(value: string): string {
  const name = pascalCase(value).slice(0, 60);
  return RESERVED_COMPONENT.has(name) ? `Custom${name}` : name;
}

/** The only renaming done to a draft; references are checked as written. */
export function normaliseSpec(draft: DraftSpec): DraftSpec {
  const trim = (list: string[]) => [
    ...new Set(list.map((s) => s.trim()).filter(Boolean)),
  ];
  return {
    ...draft,
    name: componentName(draft.name),
    interactions: trim(draft.interactions),
    responsive: trim(draft.responsive),
    accessibility: trim(draft.accessibility),
    keyboard: trim(draft.keyboard),
    validationRequirements: trim(draft.validationRequirements),
  };
}
