import type { Condition, DraftSpec, SpecElement } from "./spec";

/**
 * Semantic checks a schema cannot express: references resolve, names are safe
 * identifiers, the tree is a tree and controls are accessible. A spec with no
 * errors can be compiled by an adapter without producing broken code.
 */
const IDENTIFIER = /^[a-z][A-Za-z0-9]{0,39}$/;
const RESERVED = new Set([
  "key",
  "ref",
  "children",
  "className",
  "item",
  "index",
  "props",
  "state",
  "variant",
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "default",
  "delete",
  "do",
  "else",
  "enum",
  "export",
  "extends",
  "false",
  "finally",
  "for",
  "function",
  "if",
  "import",
  "in",
  "instanceof",
  "new",
  "null",
  "return",
  "super",
  "switch",
  "this",
  "throw",
  "true",
  "try",
  "typeof",
  "var",
  "void",
  "while",
  "with",
  "yield",
  "let",
  "static",
  "await",
  "interface",
  "arguments",
  "entry",
  "entryIndex",
  "eval",
  "useState",
  "undefined",
  "constructor",
  "prototype",
]);
const VOID_TAGS = new Set(["img", "input", "hr"]);
/** Which elements each restricted attribute is valid on. */
const ATTRIBUTE_TAGS: Record<string, string[]> = {
  href: ["a"],
  src: ["img"],
  alt: ["img"],
  placeholder: ["input", "textarea"],
  type: ["button", "input"],
  for: ["label"],
  disabled: ["button", "input", "textarea"],
  name: ["button", "input", "textarea"],
};
const BUTTON_TYPES = ["button", "submit", "reset"];
const INPUT_TYPES = [
  "text",
  "email",
  "password",
  "number",
  "search",
  "checkbox",
  "tel",
  "url",
  "date",
];
const INTERACTIVE = new Set(["button", "a", "input", "textarea", "label"]);
export const REFERENCE = /\{(props|state|item|variant)\.([A-Za-z0-9]+)\}/g;

export const setterName = (state: string) =>
  `set${state.charAt(0).toUpperCase()}${state.slice(1)}`;

function parseJson(
  value: string,
): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(value) };
  } catch {
    return { ok: false };
  }
}

function matches(type: string, value: unknown): boolean {
  if (type === "stringList") {
    return Array.isArray(value) && value.every((v) => typeof v === "string");
  }
  return typeof value === type && (type !== "number" || Number.isFinite(value));
}

/**
 * URLs can reach href or src through props, items or state, so script schemes
 * are refused anywhere. Browsers ignore spaces and control characters in them.
 */
const isScriptUrl = (value: string) =>
  /^(javascript|vbscript|data):\S/i.test(
    [...value].filter((c) => c > " ").join(""),
  ) && !/^data:\s/i.test(value);

function strings(value: unknown): string[] {
  if (typeof value === "string") {
    const parsed = /^\s*[[{"]/.test(value) ? parseJson(value) : null;
    return parsed?.ok ? strings(parsed.value) : [value];
  }
  return value && typeof value === "object"
    ? Object.values(value).flatMap(strings)
    : [];
}

export function validateSpec(spec: DraftSpec): string[] {
  const errors: string[] = [];
  const fail = (message: string) => errors.push(message);

  if (strings(spec).some(isScriptUrl)) {
    fail("javascript:, vbscript: and data: URLs are not allowed.");
  }

  const names = new Set<string>();
  const declare = (name: string, what: string) => {
    if (!IDENTIFIER.test(name) || RESERVED.has(name))
      fail(
        `${what} "${name}" must be a camelCase identifier that is not reserved.`,
      );
    if (names.has(name)) fail(`Name "${name}" is declared twice.`);
    names.add(name);
  };

  const props = new Map(spec.props.map((p) => [p.name, p]));
  const states = new Map(spec.states.map((s) => [s.name, s]));
  const variants = new Map(spec.variants.map((v) => [v.name, v]));

  for (const prop of spec.props) {
    declare(prop.name, "Prop");
    if (prop.type === "event") {
      if (!/^on[A-Z]/.test(prop.name))
        fail(`Event prop "${prop.name}" must start with "on".`);
      continue;
    }
    const parsed = parseJson(prop.defaultJson);
    if (!parsed.ok) {
      fail(`Prop "${prop.name}" has a defaultJson that is not valid JSON.`);
      continue;
    }
    if (prop.type !== "list") {
      if (!matches(prop.type, parsed.value))
        fail(`Prop "${prop.name}" default is not a ${prop.type}.`);
      continue;
    }
    const fields = prop.itemFields;
    if (!fields.length) fail(`List prop "${prop.name}" needs itemFields.`);
    for (const f of fields) {
      if (!IDENTIFIER.test(f.name) || RESERVED.has(f.name))
        fail(
          `Item field "${f.name}" of "${prop.name}" is not a safe identifier.`,
        );
    }
    const list = parsed.value;
    const valid =
      Array.isArray(list) &&
      list.length <= 30 &&
      list.every(
        (entry) =>
          entry !== null &&
          typeof entry === "object" &&
          Object.keys(entry).length === fields.length &&
          fields.every(
            (f) =>
              Object.hasOwn(entry, f.name) &&
              matches(f.type, (entry as Record<string, unknown>)[f.name]),
          ),
      );
    if (!valid)
      fail(
        `Prop "${prop.name}" default must be a JSON array of objects with exactly the itemFields.`,
      );
  }

  for (const variant of spec.variants) {
    declare(variant.name, "Variant");
    if (!variant.options.includes(variant.default))
      fail(`Variant "${variant.name}" default is not one of its options.`);
    if (!variant.options.every((o) => /^[A-Za-z0-9_-]{1,30}$/.test(o)))
      fail(`Variant "${variant.name}" options must be short words.`);
  }

  for (const state of spec.states) {
    declare(state.name, "State");
    declare(setterName(state.name), "State setter");
    const parsed = parseJson(state.initialJson);
    if (!parsed.ok || !matches(state.type, parsed.value))
      fail(`State "${state.name}" initialJson is not a ${state.type}.`);
  }

  // ---- elements ----
  const seen = new Map<string, SpecElement>();
  const scopes = new Map<string, Map<string, string>>(); // element id -> item fields
  const roots = spec.elements.filter((e) => e.parent === null);
  if (roots.length !== 1 || spec.elements[0]?.parent !== null)
    fail("Exactly one root element is required, listed first.");

  const listFields = (name: string) =>
    new Map<string, string>(
      props.get(name)?.itemFields.map((f) => [f.name, f.type]) ?? [],
    );

  for (const el of spec.elements) {
    const at = `Element "${el.id}"`;
    if (seen.has(el.id)) fail(`${at} id is used twice.`);
    const parent = el.parent === null ? undefined : seen.get(el.parent);
    if (el.parent !== null && !parent)
      fail(`${at} parent "${el.parent}" must be listed before it.`);
    if (parent && VOID_TAGS.has(parent.tag))
      fail(`${at} cannot be inside <${parent.tag}>.`);
    seen.set(el.id, el);

    // A list prop brings its fields into scope; a stringList field brings "entry".
    let scope = parent ? scopes.get(parent.id) : undefined;
    if (el.repeat !== null) {
      const [kind, name] = el.repeat.split(".");
      if (kind === "props" && props.get(name)?.type === "list" && !scope) {
        scope = listFields(name);
      } else if (kind === "item" && scope?.get(name) === "stringList") {
        scope = new Map([...scope, ["entry", "string"]]);
      } else {
        fail(
          `${at} repeat must be "props.<list prop>", or "item.<stringList field>" inside one.`,
        );
      }
    }
    if (scope) scopes.set(el.id, scope);

    const check = (kind: string, name: string, where: string) => {
      const found =
        kind === "props"
          ? props.has(name) &&
            !["event", "list"].includes(props.get(name)!.type)
          : kind === "state"
            ? states.has(name)
            : kind === "variant"
              ? variants.has(name)
              : kind === "item"
                ? (scope?.has(name) ?? false)
                : false;
      if (!found)
        fail(`${at} ${where} refers to unknown or unusable "${kind}.${name}".`);
    };
    const template = (value: string, where: string) => {
      for (const [, kind, name] of value.matchAll(REFERENCE))
        check(kind, name, where);
      if (/\{(props|state|item|variant)/.test(value.replace(REFERENCE, "")))
        fail(`${at} ${where} has a malformed reference.`);
    };
    const when = (c: Condition) => {
      const [kind, name] = c.source.split(".");
      check(kind, name, "condition");
      template(c.value, "condition value");
    };

    if (el.text !== null) {
      template(el.text, "text");
      if (VOID_TAGS.has(el.tag)) fail(`${at} <${el.tag}> cannot have text.`);
    }
    if (el.showIf) when(el.showIf);
    el.styleWhen.forEach((s) => when(s.when));

    const attributes = new Map(el.attributes.map((a) => [a.name, a.value]));
    if (attributes.size !== el.attributes.length)
      fail(`${at} repeats an attribute.`);
    for (const [name, value] of attributes) {
      template(value, `attribute ${name}`);
      if (ATTRIBUTE_TAGS[name] && !ATTRIBUTE_TAGS[name].includes(el.tag))
        fail(`${at} attribute ${name} is not valid on <${el.tag}>.`);
      if (
        name === "type" &&
        !(el.tag === "button" ? BUTTON_TYPES : INPUT_TYPES).includes(value)
      )
        fail(`${at} type "${value}" is not allowed.`);
      if (
        name === "aria-live" &&
        !["off", "polite", "assertive"].includes(value)
      )
        fail(`${at} aria-live must be off, polite or assertive.`);
      if (
        (name === "href" || name === "src") &&
        !/^(https?:\/\/|\/|#|\{)/.test(value)
      )
        fail(`${at} ${name} must be an http(s), relative or anchor URL.`);
    }

    if (el.onClick) {
      if (el.tag !== "button" && el.tag !== "a")
        fail(
          `${at} only button or a can have onClick, so it works from the keyboard.`,
        );
      const { type, target, value } = el.onClick;
      template(value, "action value");
      if (type === "emit") {
        if (props.get(target)?.type !== "event")
          fail(`${at} emit target "${target}" is not an event prop.`);
      } else {
        const state = states.get(target);
        if (!state) fail(`${at} action target "${target}" is not a state.`);
        else if (type === "toggleState" && state.type !== "boolean")
          fail(`${at} toggleState needs a boolean state.`);
        else if (
          type === "setState" &&
          state.type !== "string" &&
          !value.includes("{")
        ) {
          const parsed = parseJson(value);
          if (!parsed.ok || !matches(state.type, parsed.value))
            fail(`${at} value "${value}" is not a ${state.type}.`);
        }
      }
    }

    if (el.bind !== null) {
      const state = states.get(el.bind);
      if (!["input", "textarea"].includes(el.tag) || !state)
        fail(`${at} bind needs an input or textarea and an existing state.`);
      else if (
        attributes.get("type") === "checkbox"
          ? state.type !== "boolean"
          : state.type !== "string"
      )
        fail(`${at} bound state "${el.bind}" has the wrong type.`);
    }

    // An icon alone in a span would sit beside its button, not inside it.
    if (
      el.style.some((s) => s.startsWith("icon-")) &&
      el.tag !== "button" &&
      el.tag !== "a" &&
      !el.text &&
      !spec.elements.some((c) => c.parent === el.id)
    )
      fail(
        `${at} is only an icon. Put the icon style on the button or text it belongs to and remove this element.`,
      );

    // Accessibility
    if (el.tag === "img" && !attributes.has("alt"))
      fail(`${at} img needs an alt attribute.`);
    if (el.tag === "button" || el.tag === "a") {
      const named =
        el.text?.trim() ||
        attributes.get("aria-label")?.trim() ||
        spec.elements.some((c) => c.parent === el.id && c.text?.trim());
      if (!named) fail(`${at} ${el.tag} needs visible text or aria-label.`);
    }
    if (el.tag === "a" && !attributes.has("href"))
      fail(`${at} a needs an href.`);
    if (el.tag === "input" || el.tag === "textarea") {
      const id = attributes.get("id");
      const labelled =
        attributes.has("aria-label") ||
        parent?.tag === "label" ||
        (id &&
          spec.elements.some(
            (c) =>
              c.tag === "label" &&
              c.attributes.some((a) => a.name === "for" && a.value === id),
          ));
      if (!labelled) fail(`${at} needs a label or aria-label.`);
    }
    for (
      let up = parent;
      up &&
      INTERACTIVE.has(el.tag) &&
      el.tag !== "input" &&
      el.tag !== "textarea";
      up = up.parent ? seen.get(up.parent) : undefined
    ) {
      if (up.tag === "button" || up.tag === "a") {
        fail(`${at} cannot nest an interactive element inside <${up.tag}>.`);
        break;
      }
    }
  }

  const submits = spec.elements.some(
    (e) =>
      e.tag === "button" &&
      e.attributes.some((a) => a.name === "type" && a.value === "submit"),
  );
  if (spec.elements.some((e) => e.tag === "form") && !submits) {
    fail('A form needs a button with attribute type "submit".');
  }

  return errors;
}
