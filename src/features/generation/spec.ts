import { z } from "zod";

/**
 * The Universal Component Specification: a framework-independent description
 * of one component. The AI produces a *draft*; application code validates it,
 * normalises names and adds dependencies. Bump SPEC_VERSION on breaking change.
 *
 * Every field is required (nullable where empty) so the schema can be enforced
 * by providers' strict structured output. Elements are a flat list linked by
 * `parent` to avoid a recursive schema.
 */
export const SPEC_VERSION = "1.0";

export const TAGS = [
  "div",
  "section",
  "article",
  "header",
  "footer",
  "nav",
  "ul",
  "ol",
  "li",
  "h2",
  "h3",
  "h4",
  "p",
  "span",
  "strong",
  "small",
  "button",
  "a",
  "img",
  "form",
  "label",
  "input",
  "textarea",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "figure",
  "figcaption",
  "hr",
  "dl",
  "dt",
  "dd",
] as const;

export const ATTRIBUTES = [
  "aria-label",
  "aria-pressed",
  "aria-expanded",
  "aria-live",
  "role",
  "type",
  "placeholder",
  "alt",
  "src",
  "href",
  "id",
  "for",
  "name",
  "disabled",
] as const;

export const STYLES = [
  "stack",
  "row",
  "row-wrap",
  "grid-2",
  "grid-3",
  "grid-4",
  "items-center",
  "justify-center",
  "justify-between",
  "gap-sm",
  "gap-md",
  "gap-lg",
  "pad-sm",
  "pad-md",
  "pad-lg",
  "full-width",
  "narrow",
  "wide",
  "centered",
  "grow",
  "surface",
  "muted-surface",
  "bordered",
  "shadow",
  "rounded",
  "tone-success",
  "tone-warning",
  "tone-danger",
  "highlight",
  "selected",
  "divider-top",
  "text-center",
  "text-small",
  "text-large",
  "title",
  "display",
  "bold",
  "muted",
  "accent-text",
  "list-plain",
  "button-primary",
  "button-secondary",
  "button-ghost",
  "segmented",
  "field",
  "badge",
  "avatar",
  "visually-hidden",
  // Added in Phase 3. Additions keep older specifications valid.
  "compact",
  "spinner",
  "icon-arrow",
  "icon-check",
  "icon-plus",
  "icon-close",
  "icon-star",
  "items-start",
  // Drawn by the framework adapter, so every stack looks alike.
  "fill-accent",
  "fill-image",
] as const;
export type Style = (typeof STYLES)[number];

const styles = z.array(z.enum(STYLES));

const condition = z.strictObject({
  /** "props.x", "state.x" or "item.x" */
  source: z.string(),
  op: z.enum(["equals", "notEquals", "truthy", "falsy"]),
  value: z.string(),
});

const action = z.strictObject({
  type: z.enum(["setState", "toggleState", "emit"]),
  /** A state name, or an event prop name for "emit". */
  target: z.string(),
  value: z.string(),
});

const scalar = z.enum(["string", "number", "boolean", "stringList"]);

export const draftSpecSchema = z.strictObject({
  name: z.string().min(1).max(60),
  purpose: z.string().min(1).max(200),
  description: z.string().min(1).max(600),
  props: z
    .array(
      z.strictObject({
        name: z.string(),
        type: z.enum(["string", "number", "boolean", "list", "event"]),
        description: z.string().max(200),
        /** JSON-encoded default, e.g. "\"Save\"", "3", "[{...}]"; "" for events. */
        defaultJson: z.string().max(4000),
        /** Field shapes for list items; empty otherwise. */
        itemFields: z.array(z.strictObject({ name: z.string(), type: scalar })),
      }),
    )
    .max(20),
  variants: z
    .array(
      z.strictObject({
        name: z.string(),
        options: z.array(z.string()).min(2).max(8),
        default: z.string(),
      }),
    )
    .max(5),
  states: z
    .array(
      z.strictObject({
        name: z.string(),
        type: z.enum(["string", "number", "boolean"]),
        initialJson: z.string().max(200),
        description: z.string().max(200),
      }),
    )
    .max(8),
  elements: z
    .array(
      z.strictObject({
        id: z.string(),
        parent: z.string().nullable(),
        tag: z.enum(TAGS),
        /** Literal text with optional {props.x} {state.x} {item.x} {variant.x}. */
        text: z.string().max(400).nullable(),
        /** "props.x" or "item.x": render once per entry. */
        repeat: z.string().nullable(),
        showIf: condition.nullable(),
        onClick: action.nullable(),
        /** State name this input or textarea edits. */
        bind: z.string().nullable(),
        attributes: z.array(
          z.strictObject({
            name: z.enum(ATTRIBUTES),
            value: z.string().max(300),
          }),
        ),
        style: styles,
        styleWhen: z.array(z.strictObject({ when: condition, style: styles })),
      }),
    )
    .min(1)
    .max(60),
  tokens: z.strictObject({
    accent: z.enum(["slate", "indigo", "emerald", "rose", "amber", "sky"]),
    radius: z.enum(["none", "small", "large"]),
  }),
  interactions: z.array(z.string().max(200)).max(12),
  responsive: z.array(z.string().max(200)).max(8),
  accessibility: z.array(z.string().max(200)).max(12),
  keyboard: z.array(z.string().max(200)).max(8),
  validationRequirements: z.array(z.string().max(200)).max(8),
});

export type DraftSpec = z.infer<typeof draftSpecSchema>;
export type SpecElement = DraftSpec["elements"][number];
export type Condition = z.infer<typeof condition>;

export type Dependency = {
  name: string;
  version: string;
  kind: "runtime" | "build";
};

export type ComponentSpec = DraftSpec & {
  specVersion: typeof SPEC_VERSION;
  /** Set by application code, never by AI. */
  dependencies: Dependency[];
};

/** What a provider is asked to return. */
export const interpretationSchema = z.strictObject({
  outcome: z.enum(["ok", "unsupported", "unclear"]),
  reason: z.string().max(400),
  requirements: z.array(z.string().max(200)).max(20),
  spec: draftSpecSchema.nullable(),
});

const UNENFORCEABLE = new Set([
  "$schema",
  "minLength",
  "maxLength",
  "minItems",
  "maxItems",
  "pattern",
  "format",
  "default",
]);

/**
 * The JSON Schema sent to providers. Length limits are dropped (strict modes
 * reject or ignore them); Zod still enforces them on the way back.
 */
export function interpretationJsonSchema(): Record<string, unknown> {
  return providerSchema(interpretationSchema);
}

export function providerSchema(schema: z.ZodType): Record<string, unknown> {
  const strip = (node: unknown, isMap = false): unknown => {
    if (Array.isArray(node)) return node.map((n) => strip(n));
    if (node === null || typeof node !== "object") return node;
    return Object.fromEntries(
      Object.entries(node)
        // Keys of a "properties" map are field names, not keywords.
        .filter(([key]) => isMap || !UNENFORCEABLE.has(key))
        .map(([key, value]) => [key, strip(value, key === "properties")]),
    );
  };
  return strip(z.toJSONSchema(schema)) as Record<string, unknown>;
}
