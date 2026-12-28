import { z } from "zod";
import { type DraftSpec, draftSpecSchema, type SpecElement } from "./spec";

/*
 * A refinement is a set of changes to the specification, not a new one, so
 * anything it does not mention is preserved by construction.
 */
const { shape } = draftSpecSchema;
const names = z.array(z.string()).max(60);

export const changesSchema = z.strictObject({
  elements: z
    .array(
      z.strictObject({
        after: z.string().nullable(),
        element: shape.elements.element,
      }),
    )
    .max(40),
  removeElements: names,
  props: shape.props,
  removeProps: names,
  variants: shape.variants,
  removeVariants: names,
  states: shape.states,
  removeStates: names,
  tokens: shape.tokens.nullable(),
  accessibility: shape.accessibility,
  keyboard: shape.keyboard,
  responsive: shape.responsive,
  interactions: shape.interactions,
});
export type Changes = z.infer<typeof changesSchema>;

export const refinementSchema = z.strictObject({
  outcome: z.enum(["ok", "unsupported", "unclear"]),
  reason: z.string().max(400),
  requirements: z.array(z.string().max(200)).max(10),
  changes: changesSchema.nullable(),
});

type Named = { name: string };
const merge = <T extends Named>(base: T[], set: T[], remove: string[]) => {
  const next = new Map(base.map((entry) => [entry.name, entry]));
  for (const entry of set) next.set(entry.name, entry);
  for (const name of remove) next.delete(name);
  return [...next.values()];
};

/** Root first, then depth first, keeping sibling order. */
function ordered(elements: SpecElement[]): SpecElement[] {
  const out: SpecElement[] = [];
  const visit = (parent: string | null) => {
    for (const el of elements.filter((e) => e.parent === parent)) {
      if (out.includes(el)) continue;
      out.push(el);
      visit(el.id);
    }
  };
  visit(null);
  return out;
}

export function applyChanges(spec: DraftSpec, changes: Changes): DraftSpec {
  let elements = [...spec.elements];
  for (const { after, element } of changes.elements) {
    const at = elements.findIndex((e) => e.id === element.id);
    // Replaced in place unless it moved.
    if (at >= 0 && after === null && elements[at].parent === element.parent) {
      elements[at] = element;
      continue;
    }
    elements = elements.filter((e) => e.id !== element.id);
    const sibling = elements.findIndex((e) => e.id === after);
    elements.splice(sibling < 0 ? elements.length : sibling + 1, 0, element);
  }
  const removed = new Set(changes.removeElements);
  // Orphans of a removed element go with it; `ordered` drops unreachable ones.
  elements = ordered(elements.filter((e) => !removed.has(e.id)));
  const add = (base: string[], more: string[]) => [
    ...new Set([...base, ...more]),
  ];
  return {
    ...spec,
    elements,
    props: merge(spec.props, changes.props, changes.removeProps),
    variants: merge(spec.variants, changes.variants, changes.removeVariants),
    states: merge(spec.states, changes.states, changes.removeStates),
    tokens: changes.tokens ?? spec.tokens,
    accessibility: add(spec.accessibility, changes.accessibility).slice(0, 12),
    keyboard: add(spec.keyboard, changes.keyboard).slice(0, 8),
    responsive: add(spec.responsive, changes.responsive).slice(0, 8),
    interactions: add(spec.interactions, changes.interactions).slice(0, 12),
  };
}

/** What a change takes away, to show the user before they accept it. */
export function removals(before: DraftSpec, after: DraftSpec): string[] {
  const gone = (kind: string, from: Named[], to: Named[]) =>
    from
      .filter((a) => !to.some((b) => b.name === a.name))
      .map((a) => `${kind} ${a.name}`);
  const elements = before.elements.filter(
    (a) => !after.elements.some((b) => b.id === a.id),
  ).length;
  return [
    ...gone("property", before.props, after.props),
    ...gone("variant", before.variants, after.variants),
    ...gone("state", before.states, after.states),
    ...(elements ? [`${elements} element${elements > 1 ? "s" : ""}`] : []),
  ];
}
