import { repairDraft } from "./repair";
import { ATTRIBUTES, type DraftSpec, STYLES } from "./spec";

const KNOWN_STYLES = new Set<unknown>(STYLES);
const KNOWN_ATTRIBUTES = new Set<unknown>(ATTRIBUTES);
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
    spec.elements = mergeNested(spec.elements.map(tidyElement));
  // "No fields" is sometimes written as null rather than an empty list.
  if (Array.isArray(spec.props))
    spec.props = spec.props.map((p) =>
      isObject(p) ? { ...p, itemFields: p.itemFields ?? [] } : p,
    );
  declareMissing(spec);
  return { ...reply, spec };
}

const isControl = (el: Loose) => el.tag === "button" || el.tag === "a";
const hasHref = (el: Loose) =>
  Array.isArray(el.attributes) &&
  el.attributes.some((a) => isObject(a) && a.name === "href");

/**
 * A button inside a link (or the reverse) is one control written as two, which
 * HTML forbids. They become one: a link if there is somewhere to go.
 */
function mergeNested(elements: unknown[]): unknown[] {
  const list = elements.map((el) => (isObject(el) ? { ...el } : el));
  const byId = new Map(list.filter(isObject).map((el) => [el.id, el]));
  const removed = new Set<unknown>();
  for (const inner of list.filter(isObject)) {
    if (!isControl(inner)) continue;
    // The nearest control above it; "seen" stops a parent loop.
    const seen = new Set<unknown>([inner]);
    const above = (el: Loose) =>
      typeof el.parent === "string" ? byId.get(el.parent) : undefined;
    let outer = above(inner);
    while (outer && !isControl(outer) && !seen.has(outer)) {
      seen.add(outer);
      outer = above(outer);
    }
    if (!outer || !isControl(outer) || seen.has(outer)) continue;
    const attributes = [outer, inner].flatMap((el) =>
      Array.isArray(el.attributes) ? el.attributes.filter(isObject) : [],
    );
    outer.tag = hasHref(outer) || hasHref(inner) ? "a" : "button";
    outer.attributes = [
      ...new Map(attributes.map((a) => [a.name, a])).values(),
    ].filter((a) => !(outer.tag === "a" && a.name === "type"));
    outer.text = outer.text || inner.text;
    outer.onClick = outer.onClick || inner.onClick;
    outer.style = [
      ...new Set([outer.style, inner.style].flatMap((s) => s as string[])),
    ];
    for (const child of list.filter(isObject))
      if (child.parent === inner.id) child.parent = outer.id;
    removed.add(inner);
    byId.set(inner.id, outer);
  }
  return list.filter((el) => !removed.has(el));
}

/** The condition names the instructions fix, so their meaning is known. */
const CONVENTIONAL: Record<string, [type: string, json: string]> = {
  loading: ["boolean", "false"],
  disabled: ["boolean", "false"],
  error: ["boolean", "false"],
  success: ["boolean", "false"],
  selected: ["boolean", "false"],
  errorMessage: ["string", '""'],
};

type Entry = Loose & { name: string };
const isEntry = (v: unknown): v is Entry =>
  isObject(v) && typeof v.name === "string";

/**
 * Models use the conventional names and bound fields without declaring them,
 * or declare them as a prop when they are used as state (and the reverse).
 * How a name is used says where it belongs, so it is put there.
 */
function declareMissing(spec: Loose) {
  if (![spec.props, spec.states, spec.elements].every(Array.isArray)) return;
  let props = spec.props as unknown[];
  let states = spec.states as unknown[];
  let elements = spec.elements as unknown[];
  const variants = Array.isArray(spec.variants) ? spec.variants : [];
  const find = (list: unknown[], name: string) =>
    list.find((v): v is Entry => isEntry(v) && v.name === name);
  const declared = (name: string) =>
    !!(find(props, name) ?? find(states, name) ?? find(variants, name));
  const referenced = (name: string) =>
    new RegExp(`props\\.${name}\\b`).test(JSON.stringify(elements));
  /** Turns every "props.name" reference into "state.name". */
  const readAsState = (name: string) => {
    elements = JSON.parse(
      JSON.stringify(elements).replace(
        new RegExp(`props\\.${name}\\b`, "g"),
        `state.${name}`,
      ),
    );
  };

  const fields = elements.filter(
    (el): el is Loose =>
      isObject(el) && (el.tag === "input" || el.tag === "textarea"),
  );
  const changedByElement = new Set(
    elements.flatMap((el) => {
      if (!isObject(el)) return [];
      const action = isObject(el.onClick) ? el.onClick : null;
      return [el.bind, action?.type === "emit" ? null : action?.target];
    }),
  );

  // A bound field holds what is typed, so it is state, not a prop.
  for (const el of fields) {
    const name = el.bind;
    if (typeof name !== "string" || !/^[A-Za-z0-9]+$/.test(name)) continue;
    if (find(states, name) || find(variants, name)) continue;
    const checkbox =
      Array.isArray(el.attributes) &&
      el.attributes.some(
        (a) => isObject(a) && a.name === "type" && a.value === "checkbox",
      );
    const prop = find(props, name);
    if (prop && (prop.type === "event" || prop.type === "list")) continue;
    states = [
      ...states,
      {
        name,
        type: checkbox ? "boolean" : "string",
        initialJson: prop?.defaultJson || (checkbox ? "false" : '""'),
        description: `What is in the ${name} field`,
      },
    ];
    if (prop) {
      props = props.filter((p) => p !== prop);
      readAsState(name);
    }
  }

  // State read as a prop: a condition nothing changes should be a prop.
  for (const state of states.filter(isEntry)) {
    const { name } = state;
    if (find(props, name) || !referenced(name)) continue;
    if (
      Object.hasOwn(CONVENTIONAL, name) &&
      !changedByElement.has(name) &&
      !JSON.stringify(elements).includes(`state.${name}`)
    ) {
      states = states.filter((s) => s !== state);
      props = [
        ...props,
        {
          name,
          type: state.type,
          description: state.description ?? "",
          defaultJson: state.initialJson,
          itemFields: [],
        },
      ];
    } else readAsState(name);
  }

  for (const [name, [type, json]] of Object.entries(CONVENTIONAL)) {
    if (declared(name) || !referenced(name)) continue;
    props = [
      ...props,
      {
        name,
        type,
        description: `Shows the ${name} condition`,
        defaultJson: json,
        itemFields: [],
      },
    ];
  }
  Object.assign(spec, { props, states, elements });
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
  // Invented attributes are dropped, as invented styles are.
  if (Array.isArray(full.attributes))
    full.attributes = full.attributes
      .filter((a) => !isObject(a) || KNOWN_ATTRIBUTES.has(a.name))
      .map(unquoteValue);
  // `type` means nothing on a <form> or <div>; models add it anyway.
  if (
    Array.isArray(full.attributes) &&
    full.tag !== "input" &&
    full.tag !== "button"
  )
    full.attributes = full.attributes.filter(
      (a) => !(isObject(a) && a.name === "type"),
    );
  if (typeof full.bind === "string")
    full.bind = full.bind.replace(/^state\./, "");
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
export function normaliseSpec(given: DraftSpec): DraftSpec {
  const draft = repairDraft(given);
  const trim = (list: string[]) => [
    ...new Set(list.map((s) => s.trim()).filter(Boolean)),
  ];
  return {
    ...draft,
    name: componentName(draft.name),
    // Without a message, switching the error on would show nothing.
    props: draft.props.map((p) =>
      p.name === "errorMessage" && p.type === "string" && p.defaultJson === '""'
        ? { ...p, defaultJson: '"Something went wrong."' }
        : p,
    ),
    interactions: trim(draft.interactions),
    responsive: trim(draft.responsive),
    accessibility: trim(draft.accessibility),
    keyboard: trim(draft.keyboard),
    validationRequirements: trim(draft.validationRequirements),
  };
}
