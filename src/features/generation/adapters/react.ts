import type { ComponentSpec, Condition, SpecElement, Style } from "../spec";
import { REFERENCE, setterName } from "../validate-spec";
import { isLayout } from "./layout";
import type {
  CssAdapter,
  FrameworkAdapter,
  LibraryAdapter,
  Look,
  Props,
  View,
} from "./types";

/*
 * Compiles a validated specification to a React component. Every string from
 * the specification reaches the output only through JSON.stringify or as an
 * identifier that validateSpec has checked, so it cannot inject code.
 */
const str = (value: string) => JSON.stringify(value);
const comment = (value: string) =>
  value.replace(/\*\//g, "* /").replace(/\s+/g, " ");

type Import = View["import"];
type Scope = {
  spec: ComponentSpec;
  css: CssAdapter;
  library: LibraryAdapter | null;
  imports: Map<string, Import>;
  /** The condition under which an ancestor has a background. */
  filled?: string;
};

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
  // "{item.name}" is compared with the entry's name, not with that text.
  const expected = [...c.value.matchAll(REFERENCE)].length
    ? `String(${expression(c.value)})`
    : str(c.value);
  return `String(${value}) ${c.op === "equals" ? "===" : "!=="} ${expected}`;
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

/** Options from a list need an outline, or unpicked ones read as plain text. */
const unpicked = (el: SpecElement): Style =>
  el.repeat || el.onClick?.type === "toggleState"
    ? "button-secondary"
    : "button-ghost";

/**
 * The state condition of a button that is visibly on or off: one choice among
 * several, or a toggle marked "selected".
 */
function choice(el: SpecElement, { spec }: Scope): Condition | null {
  const action = el.onClick;
  if (el.tag !== "button" || !action) return null;
  if (action.type === "toggleState") {
    const pressed =
      !el.attributes.some((a) => a.name === "role") &&
      el.styleWhen.some(
        (w) =>
          w.when.source === `state.${action.target}` &&
          w.style.includes("selected"),
      );
    return pressed
      ? { source: `state.${action.target}`, op: "truthy", value: "" }
      : null;
  }
  if (action.type !== "setState") return null;
  const state = spec.states.find((s) => s.name === action.target);
  const marked = el.styleWhen.some(
    (w) => w.when.source === `state.${action.target}`,
  );
  if (state?.type !== "string" || !marked) {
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

function className(
  el: SpecElement,
  { spec, css }: Pick<Scope, "spec" | "css">,
): string | null {
  const chosen = choice(el, { spec } as Scope);
  if (chosen) {
    // Exactly one look applies, so selected and unselected never conflict.
    const look = (style: Style) =>
      css.classesFor(
        [...el.style.filter((s) => !/^(button-|selected$)/.test(s)), style],
        spec.tokens,
        el.tag,
      );
    return `className={${condition(chosen)} ? ${str(look("button-primary"))} : ${str(look(unpicked(el)))}}`;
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

const prop = (name: string, value: unknown) =>
  typeof value === "string" && !/["\\]/.test(value)
    ? `${name}="${value}"`
    : `${name}={${JSON.stringify(value)}}`;

/** Entries of `next` that differ from `base`. */
const changed = (base: Props = {}, next: Props = {}): Props =>
  Object.fromEntries(
    Object.entries(next).filter(
      ([key, value]) => JSON.stringify(base[key]) !== JSON.stringify(value),
    ),
  );

const hasKeys = (value: Props | undefined) =>
  !!value && Object.keys(value).length > 0;

/**
 * The library's props for an element, including the ones that depend on state.
 * Conditions are ordinary JSX spreads, so no class strings have to be merged.
 */
function libraryProps(el: SpecElement, scope: Scope, view: View): string[] {
  const owned = (styles: Style[]) =>
    view.look(
      scope.css.id === "none" ? styles : styles.filter((s) => !isLayout(s)),
    );
  const chosen = choice(el, scope);
  if (chosen) {
    const rest = el.style.filter((s) => !/^(button-|selected$)/.test(s));
    const on = owned([...rest, "button-primary"]);
    const off = owned([...rest, unpicked(el)]);
    const test = condition(chosen);
    return [
      `{...(${test} ? ${JSON.stringify(on.props)} : ${JSON.stringify(off.props)})}`,
      ...(on.sx || off.sx
        ? [
            `sx={${test} ? ${JSON.stringify(on.sx)} : ${JSON.stringify(off.sx)}}`,
          ]
        : []),
    ];
  }
  const base: Look = owned(el.style);
  const conditions = el.styleWhen.map((when) => {
    const next = owned([...el.style, ...when.style]);
    return {
      test: condition(when.when),
      props: changed(base.props, next.props),
      sx: changed(base.sx, next.sx),
    };
  });
  // A prop that a condition can change is written in one spread with its
  // default, since repeating a JSX attribute is a type error.
  const overridden = new Set(conditions.flatMap((c) => Object.keys(c.props)));
  const out = Object.entries(base.props)
    .filter(([name]) => !overridden.has(name))
    .map(([name, value]) => prop(name, value));
  if (overridden.size) {
    const entries = [
      ...Object.entries(base.props)
        .filter(([name]) => overridden.has(name))
        .map(([name, value]) => `${str(name)}: ${JSON.stringify(value)}`),
      ...conditions
        .filter((c) => hasKeys(c.props))
        .map((c) => `...(${c.test} ? ${JSON.stringify(c.props)} : {})`),
    ];
    out.push(`{...{ ${entries.join(", ")} }}`);
  }
  const conditionalSx = conditions.filter((c) => hasKeys(c.sx));
  if (conditionalSx.length)
    out.push(
      `sx={[${[
        JSON.stringify(base.sx ?? {}),
        ...conditionalSx.map((c) => `${c.test} ? ${JSON.stringify(c.sx)} : {}`),
      ].join(", ")}]}`,
    );
  else if (hasKeys(base.sx)) out.push(`sx={${JSON.stringify(base.sx)}}`);
  return out;
}

/** Layout classes from the CSS framework, when a library owns the rest. */
function layoutClass(el: SpecElement, { spec, css }: Scope): string | null {
  if (css.id === "none") return null;
  return className(
    {
      ...el,
      onClick: null,
      style: el.style.filter(isLayout),
      styleWhen: el.styleWhen.map((w) => ({
        ...w,
        style: w.style.filter(isLayout),
      })),
    },
    { spec, css },
  );
}

/**
 * The prop an element exists only to show, such as an error message. While it
 * is empty the element would be a blank box or line, so it is left out.
 */
function onlyShows(el: SpecElement, spec: ComponentSpec): string | null {
  const name = el.text?.match(/^\{props\.([A-Za-z0-9]+)\}$/)?.[1];
  const textual = ["p", "span", "small", "strong", "h2", "h3", "h4"];
  if (!name || !textual.includes(el.tag) || el.style.some((s) => ICONS[s]))
    return null;
  if (spec.elements.some((c) => c.parent === el.id)) return null;
  return spec.props.find((p) => p.name === name)?.type === "string"
    ? name
    : null;
}

const isSpinner = (el: SpecElement) => el.style.includes("spinner");

/**
 * A spinner that belongs to no single button means the whole component is
 * loading, so its buttons must not be pressed meanwhile.
 */
function loadingProp(spec: ComponentSpec): string | null {
  if (!spec.props.some((p) => p.name === "loading" && p.type === "boolean"))
    return null;
  const standalone = spec.elements.some(
    (el) =>
      isSpinner(el) &&
      spec.elements.find((p) => p.id === el.parent)?.tag !== "button",
  );
  return standalone ? "loading" : null;
}

/** A spinner or status message takes a grid's full row, not the next cell. */
function spansGrid(el: SpecElement, spec: ComponentSpec): boolean {
  const parent = spec.elements.find((p) => p.id === el.parent);
  if (!parent?.style.some((s) => /^grid-/.test(s))) return false;
  const source = el.showIf?.source;
  return (
    isSpinner(el) || source === "props.loading" || source === "props.error"
  );
}

const ACCENT_HEX = {
  slate: "#334155",
  indigo: "#4338ca",
  emerald: "#047857",
  rose: "#be123c",
  amber: "#fbbf24",
  sky: "#0369a1",
};

/** When an element has this background: "true", a condition, or never. */
function when(el: SpecElement, fill: Style): string | null {
  if (el.style.includes(fill)) return "true";
  const tests = el.styleWhen
    .filter((w) => w.style.includes(fill))
    .map((w) => condition(w.when));
  return tests.length ? tests.join(" || ") : null;
}

const inline = (test: string, style: string) =>
  test === "true" ? `...${style}` : `...(${test} ? ${style} : {})`;

/**
 * Inline styles, which beat any framework's or library's own colours: the
 * backgrounds, what sits on them, and grid placement.
 */
function inlineStyle(el: SpecElement, { spec, filled }: Scope): string | null {
  const parts: string[] = [];
  if (spansGrid(el, spec)) parts.push('gridColumn: "1 / -1"');
  const accent = when(el, "fill-accent");
  if (accent) {
    const text = spec.tokens.accent === "amber" ? "#0f172a" : "#fff";
    parts.push(
      inline(
        accent,
        `{ background: ${str(ACCENT_HEX[spec.tokens.accent])}, color: ${str(text)} }`,
      ),
    );
  }
  const image = when(el, "fill-image");
  if (image) {
    // The dark wash keeps light text readable over any picture.
    const layers =
      '`linear-gradient(rgba(15, 23, 42, 0.6), rgba(15, 23, 42, 0.6)), ${backgroundImage ? `url(${JSON.stringify(backgroundImage)}), ` : ""}linear-gradient(135deg, #64748b, #1e293b 55%, #0f766e)`';
    parts.push(
      inline(
        image,
        `{ backgroundImage: ${layers}, backgroundSize: "cover", backgroundPosition: "center", color: "#fff" }`,
      ),
    );
    // Its solid colour is as tall, so switching backgrounds doesn't jump.
    const filledTest =
      accent && accent !== image
        ? [accent, image].includes("true")
          ? "true"
          : `${accent} || ${image}`
        : image;
    parts.push(
      inline(
        filledTest,
        '{ minHeight: "24rem", display: "flex", flexDirection: "column", justifyContent: "center" }',
      ),
    );
  }
  if (filled) {
    if (el.tag === "button")
      parts.push(inline(filled, '{ background: "#fff", color: "#0f172a" }'));
    else if (el.style.some((s) => s === "muted" || s === "accent-text"))
      parts.push(inline(filled, '{ color: "inherit" }'));
  }
  return parts.length ? `style={{ ${parts.join(", ")} }}` : null;
}

function render(el: SpecElement, scope: Scope): string {
  const children = scope.spec.elements.filter((c) => c.parent === el.id);
  const fills = [when(el, "fill-accent"), when(el, "fill-image")].filter(
    Boolean,
  );
  // What is inside a background has to stay readable on it.
  const inside = fills.length
    ? { ...scope, filled: fills.includes("true") ? "true" : fills.join(" || ") }
    : scope;
  const repeated = el.repeat !== null;
  // "props.tiers" loops over objects; "item.features" over their strings.
  const [from, list] = el.repeat?.split(".") ?? [];
  const nested = from === "item";
  const selected = choice(el, scope);
  const view = scope.library?.view(el, { spec: scope.spec });
  if (view)
    scope.imports.set(`${view.import.from} ${view.import.name}`, view.import);
  const key = repeated ? `key={${nested ? "entryIndex" : "index"}}` : null;
  const own = el.attributes.filter(
    (a) => !(selected && a.name === "aria-pressed"),
  );
  // Some library parts pass these to an inner element, or set them already.
  const inner = own.filter((a) => view?.inner?.names.includes(a.name));
  const attrs = [
    key,
    view ? layoutClass(el, scope) : className(el, scope),
    ...(view ? libraryProps(el, scope, view) : []),
    ...own
      .filter((a) => !inner.includes(a) && !view?.omit?.includes(a.name))
      .map((a) => attribute(a.name, a.value)),
    inner.length
      ? `${view!.inner!.prop}={{ ${view!.inner!.key}: { ${inner.map((a) => `${str(a.name)}: ${expression(a.value)}`).join(", ")} } }}`
      : null,
    el.tag === "button" && !el.attributes.some((a) => a.name === "type")
      ? 'type="button"'
      : null,
    el.onClick ? handler(el, scope) : null,
    selected ? `aria-pressed={${condition(selected)}}` : null,
    el.tag === "button" &&
    loadingProp(scope.spec) &&
    !own.some((a) => a.name === "disabled")
      ? "disabled={loading}"
      : null,
    inlineStyle(el, scope),
  ];
  const shown = onlyShows(el, scope.spec);
  const test =
    [el.showIf && condition(el.showIf), shown && `Boolean(${shown})`]
      .filter(Boolean)
      .join(" && ") || null;
  const wrap = (jsx: string) => {
    if (repeated) {
      const body = test ? `${test} ? (\n${jsx}\n) : null` : jsx;
      const loop = nested
        ? `item.${list}.map((entry, entryIndex)`
        : `${list}.map((item, index)`;
      return `{${loop} => (\n${body}\n))}`;
    }
    return test ? `{${test} ? (\n${jsx}\n) : null}` : jsx;
  };
  if (view?.compound)
    return wrap(
      view.compound({
        key,
        className: layoutClass(el, scope),
        attributes: own
          .filter((a) => a.name !== "type")
          .map((a) => [a.name, expression(a.value)]),
        checked: el.bind,
        setter: el.bind ? setterName(el.bind) : null,
      }),
    );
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

  const tag = view?.component ?? el.tag;
  if (view?.textProp && el.text !== null)
    attrs.push(`${view.textProp}={${expression(el.text)}}`);
  const open = `<${tag} ${attrs.filter(Boolean).join(" ")}`;
  const content = [
    el.text !== null && !view?.textProp ? `{${expression(el.text)}}` : "",
    ...children.map((child) => render(child, inside)),
    ...icons(el),
  ].join("\n");
  return wrap(
    content.trim() ? `${open}>\n${content}\n</${tag}>` : `${open} />`,
  );
}

const TYPES = {
  string: "string",
  number: "number",
  boolean: "boolean",
  stringList: "string[]",
};

/** A component named like an import would shadow it, so the import is aliased. */
function importLines(imports: Import[], component: string): string[] {
  const local = (i: Import) =>
    i.name === component ? `Library${i.name}` : i.name;
  const defaults = imports
    .filter((i) => i.default)
    .map((i) => `import ${local(i)} from "${i.from}";`);
  const groups = new Map<string, string[]>();
  for (const i of imports.filter((i) => !i.default))
    groups.set(i.from, [
      ...(groups.get(i.from) ?? []),
      i.name === component ? `${i.name} as ${local(i)}` : i.name,
    ]);
  return [
    ...defaults,
    ...[...groups].map(
      ([from, names]) => `import { ${names.join(", ")} } from "${from}";`,
    ),
  ].sort();
}

function source(
  spec: ComponentSpec,
  css: CssAdapter,
  library: LibraryAdapter | null,
): string {
  const scope: Scope = { spec, css, library, imports: new Map() };
  const itemType = (prop: string) =>
    `${spec.name}${prop.charAt(0).toUpperCase()}${prop.slice(1)}Item`;
  const body = render(spec.elements[0], scope);
  const imports = [...scope.imports.values()];
  // Default imports keep their alias in the markup too.
  const markup = imports.some((i) => i.name === spec.name)
    ? body.replace(
        new RegExp(`(</?)${spec.name}(?=[\\s/>.])`, "g"),
        `$1Library${spec.name}`,
      )
    : body;
  const lines: string[] = ['"use client";', ""];
  if (spec.states.length) lines.push('import { useState } from "react";');
  lines.push(...importLines(imports, spec.name), "");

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

  // A wrapper carries the caller's className and any variant attributes.
  const data = spec.variants.map(
    (v) => `data-${v.name.toLowerCase()}={${v.name}}`,
  );
  lines.push(
    "",
    "return (",
    `<div ${["className={className}", ...data].join(" ")}>`,
    markup,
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
  // Always emits TypeScript; the language adapter turns it into JavaScript.
  generate: (spec, { css, library }) => [
    { path: `${spec.name}.tsx`, content: source(spec, css, library) },
  ],
};
