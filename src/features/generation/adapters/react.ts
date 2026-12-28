import type { ComponentSpec, Condition, SpecElement, Style } from "../spec";
import { REFERENCE, setterName } from "../validate-spec";
import type { CssAdapter, FrameworkAdapter } from "./types";

/*
 * Compiles a validated specification to a React component. Every string from
 * the specification reaches the output only through JSON.stringify or as an
 * identifier that validateSpec has checked, so it cannot inject code.
 */
const str = (value: string) => JSON.stringify(value);
const comment = (value: string) =>
  value.replace(/\*\//g, "* /").replace(/\s+/g, " ");

type Scope = { spec: ComponentSpec; css: CssAdapter };

const reference = (kind: string, name: string) => {
  if (kind !== "item") return name;
  return name === "entry" ? "entry" : `item.${name}`;
};

/** Literal text made safe inside a template literal. */
const literal = (value: string) =>
  str(value).slice(1, -1).replace(/[`$]/g, "\\$&");

/** "Save {props.n}" -> a JS expression. */
function expression(template: string): string {
  const matches = [...template.matchAll(REFERENCE)];
  if (!matches.length) return str(template);
  if (matches[0][0] === template) {
    return reference(matches[0][1], matches[0][2]);
  }
  let out = "";
  let last = 0;
  for (const match of matches) {
    out += literal(template.slice(last, match.index));
    out += "${" + reference(match[1], match[2]) + "}";
    last = match.index + match[0].length;
  }
  return `\`${out}${literal(template.slice(last))}\``;
}

function condition(c: Condition): string {
  const [kind, name] = c.source.split(".");
  const value = reference(kind, name);
  if (c.op === "truthy") return `Boolean(${value})`;
  if (c.op === "falsy") return `!${value}`;
  return `String(${value}) ${c.op === "equals" ? "===" : "!=="} ${str(c.value)}`;
}

function handler(el: SpecElement, { spec }: Scope): string {
  const { type, target, value } = el.onClick!;
  if (type === "emit")
    return `onClick={() => ${target}?.(String(${expression(value)}))}`;
  const setter = setterName(target);
  if (type === "toggleState")
    return `onClick={() => ${setter}((current) => !current)}`;
  const state = spec.states.find((s) => s.name === target)!;
  const next =
    state.type === "string" || value.includes("{") ? expression(value) : value;
  const typed =
    state.type !== "string" && value.includes("{")
      ? `${state.type === "number" ? "Number" : "Boolean"}(${next})`
      : state.type === "string"
        ? `String(${next})`
        : next;
  return `onClick={() => ${setter}(${typed})}`;
}

/** The state condition of a button that picks one value among several. */
function choice(el: SpecElement, { spec }: Scope): Condition | null {
  const action = el.onClick;
  if (el.tag !== "button" || action?.type !== "setState") return null;
  const state = spec.states.find((s) => s.name === action.target);
  const marked = el.styleWhen.some(
    (w) => w.when.source === `state.${action.target}`,
  );
  if (state?.type !== "string" || !marked || action.value.includes("{")) {
    return null;
  }
  return { source: `state.${state.name}`, op: "equals", value: action.value };
}

const ATTRIBUTE_NAMES: Record<string, string> = { for: "htmlFor" };
const BOOLEAN_ATTRIBUTES = new Set([
  "disabled",
  "aria-pressed",
  "aria-expanded",
]);

function attribute(name: string, value: string): string {
  const jsx = ATTRIBUTE_NAMES[name] ?? name;
  if (BOOLEAN_ATTRIBUTES.has(name)) {
    return value === "true" || value === "false"
      ? `${jsx}={${value}}`
      : `${jsx}={String(${expression(value)}) === "true"}`;
  }
  return `${jsx}={${expression(value)}}`;
}

function className(el: SpecElement, { spec, css }: Scope): string | null {
  const chosen = choice(el, { spec, css });
  if (chosen) {
    // Exactly one look applies, so selected and unselected never conflict.
    const look = (style: Style) =>
      css.classesFor(
        [...el.style.filter((s) => !/^(button-|selected$)/.test(s)), style],
        spec.tokens,
        el.tag,
      );
    return `className={${condition(chosen)} ? ${str(look("button-primary"))} : ${str(look("button-ghost"))}}`;
  }
  // A conditional tone replaces the surface colours too, or both would apply.
  const toned = el.styleWhen.some((w) =>
    w.style.some((s) => s.startsWith("tone-")),
  );
  const base = css.classesFor(
    toned
      ? el.style.filter((s) => !/^(surface|muted-surface|bordered)$/.test(s))
      : el.style,
    spec.tokens,
    el.tag,
  );
  const extra = el.styleWhen
    .map((s) => [
      condition(s.when),
      css.classesFor(s.style, spec.tokens, el.tag),
    ])
    .filter(([, classes]) => classes);
  if (!extra.length) return base ? `className=${str(base)}` : null;
  const parts = [
    str(base),
    ...extra.map(([test, classes]) => `${test} ? ${str(classes)} : ""`),
  ];
  return `className={[${parts.join(", ")}].filter(Boolean).join(" ")}`;
}

const ICONS: Partial<Record<Style, string>> = {
  "icon-arrow": "M5 12h14M13 6l6 6-6 6",
  "icon-check": "M5 13l4 4L19 7",
  "icon-plus": "M12 5v14M5 12h14",
  "icon-close": "M6 6l12 12M18 6L6 18",
  "icon-star":
    "M12 4l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z",
};

/** A decorative icon after the element's content. The path is our own text. */
const icons = (el: SpecElement) =>
  el.style.flatMap((style) =>
    ICONS[style]
      ? [
          `<svg aria-hidden="true" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="${ICONS[style]}" /></svg>`,
        ]
      : [],
  );

function render(el: SpecElement, scope: Scope): string {
  const children = scope.spec.elements.filter((c) => c.parent === el.id);
  const repeated = el.repeat !== null;
  // "props.tiers" loops over objects; "item.features" over their strings.
  const [from, list] = el.repeat?.split(".") ?? [];
  const nested = from === "item";
  const selected = choice(el, scope);
  const attrs = [
    repeated ? `key={${nested ? "entryIndex" : "index"}}` : null,
    className(el, scope),
    ...el.attributes
      .filter((a) => !(selected && a.name === "aria-pressed"))
      .map((a) => attribute(a.name, a.value)),
    el.tag === "button" && !el.attributes.some((a) => a.name === "type")
      ? 'type="button"'
      : null,
    el.onClick ? handler(el, scope) : null,
    selected ? `aria-pressed={${condition(selected)}}` : null,
  ];
  if (el.bind) {
    const setter = setterName(el.bind);
    const checkbox = el.attributes.some(
      (a) => a.name === "type" && a.value === "checkbox",
    );
    attrs.push(
      checkbox
        ? `checked={${el.bind}} onChange={(event) => ${setter}(event.target.checked)}`
        : `value={${el.bind}} onChange={(event) => ${setter}(event.target.value)}`,
    );
  }
  // Prevent a full page reload; wire submission through an event prop.
  if (el.tag === "form")
    attrs.push("onSubmit={(event) => event.preventDefault()}");

  const open = `<${el.tag} ${attrs.filter(Boolean).join(" ")}`;
  const inner = [
    el.text !== null ? `{${expression(el.text)}}` : "",
    ...children.map((child) => render(child, scope)),
    ...icons(el),
  ].join("\n");
  let jsx = inner.trim() ? `${open}>\n${inner}\n</${el.tag}>` : `${open} />`;

  const test = el.showIf ? condition(el.showIf) : null;
  if (repeated) {
    const body = test ? `${test} ? (\n${jsx}\n) : null` : jsx;
    const loop = nested
      ? `item.${list}.map((entry, entryIndex)`
      : `${list}.map((item, index)`;
    return `{${loop} => (\n${body}\n))}`;
  }
  if (test) jsx = `{${test} ? (\n${jsx}\n) : null}`;
  return jsx;
}

const TYPES = {
  string: "string",
  number: "number",
  boolean: "boolean",
  stringList: "string[]",
};

function source(spec: ComponentSpec, css: CssAdapter): string {
  const scope = { spec, css };
  const itemType = (prop: string) =>
    `${spec.name}${prop.charAt(0).toUpperCase()}${prop.slice(1)}Item`;
  const lines: string[] = ['"use client";', ""];
  if (spec.states.length) lines.push('import { useState } from "react";', "");

  for (const prop of spec.props.filter((p) => p.type === "list")) {
    lines.push(
      `export interface ${itemType(prop.name)} {`,
      ...prop.itemFields.map((f) => `${f.name}: ${TYPES[f.type]};`),
      "}",
      "",
    );
  }

  lines.push(`export interface ${spec.name}Props {`);
  for (const p of spec.props) {
    const type =
      p.type === "list"
        ? `${itemType(p.name)}[]`
        : p.type === "event"
          ? "(value: string) => void"
          : p.type;
    lines.push(`/** ${comment(p.description)} */`, `${p.name}?: ${type};`);
  }
  for (const v of spec.variants)
    lines.push(`${v.name}?: ${v.options.map(str).join(" | ")};`);
  lines.push("className?: string;", "}", "");

  const params = [
    ...spec.props.map((p) =>
      p.type === "event"
        ? p.name
        : `${p.name} = ${JSON.stringify(JSON.parse(p.defaultJson), null, 2)}`,
    ),
    ...spec.variants.map((v) => `${v.name} = ${str(v.default)}`),
    "className",
  ];
  lines.push(
    `/** ${comment(spec.purpose)} */`,
    `export function ${spec.name}({`,
    `${params.join(",\n")},`,
    `}: ${spec.name}Props) {`,
  );
  for (const s of spec.states) {
    lines.push(
      `const [${s.name}, ${setterName(s.name)}] = useState<${s.type}>(${s.initialJson});`,
    );
  }

  const root = spec.elements[0];
  // A wrapper carries the caller's className and any variant attributes.
  const data = spec.variants.map(
    (v) => `data-${v.name.toLowerCase()}={${v.name}}`,
  );
  lines.push(
    "",
    "return (",
    `<div ${["className={className}", ...data].join(" ")}>`,
    render(root, scope),
    "</div>",
    ");",
    "}",
    "",
    `export default ${spec.name};`,
    "",
  );
  return lines.join("\n");
}

export const react: FrameworkAdapter = {
  id: "react",
  label: "React",
  languages: ["ts", "js"],
  dependencies: [{ name: "react", version: ">=18.0.0", kind: "runtime" }],
  // Always emits TypeScript; the packager strips types for JavaScript.
  generate: (spec, { css }) => [
    { path: `${spec.name}.tsx`, content: source(spec, css) },
  ],
};
