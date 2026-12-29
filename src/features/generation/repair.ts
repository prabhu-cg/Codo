import type { DraftSpec, SpecElement, Style } from "./spec";

/*
 * Repairs for slips that leave a component looking right in its specification
 * but doing nothing. Safe to run twice, so a stored specification is repaired
 * when it is next rebuilt.
 */

const conditionsOf = (el: SpecElement) => [
  ...(el.showIf ? [el.showIf] : []),
  ...el.styleWhen.map((w) => w.when),
];

const read = (json: string): unknown => {
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
};

/** States that something reads and nothing on the component can change. */
export function strandedStates(draft: DraftSpec): string[] {
  const changed = new Set(
    draft.elements.flatMap((el) => [
      el.bind,
      el.onClick && el.onClick.type !== "emit" ? el.onClick.target : null,
    ]),
  );
  return draft.states
    .map((s) => s.name)
    .filter(
      (name) =>
        !changed.has(name) &&
        draft.elements.some((el) =>
          conditionsOf(el).some((c) => c.source === `state.${name}`),
        ),
    );
}

/** A state nothing changes, standing in for a variant, is that variant. */
function joinVariants(draft: DraftSpec): DraftSpec {
  let { states, elements } = draft;
  for (const name of strandedStates(draft)) {
    const state = states.find((s) => s.name === name)!;
    const compared = elements
      .flatMap(conditionsOf)
      .filter((c) => c.source === `state.${name}` && c.value)
      .map((c) => c.value);
    const variant = draft.variants.find((v) =>
      [...compared, String(read(state.initialJson))].every((value) =>
        v.options.includes(value),
      ),
    );
    if (!variant) continue;
    elements = JSON.parse(
      JSON.stringify(elements).replace(
        new RegExp(`state\\.${name}\\b`, "g"),
        `variant.${variant.name}`,
      ),
    );
    states = states.filter((s) => s !== state);
  }
  return { ...draft, states, elements };
}

const FILLS: Record<string, Style> = {
  solid: "fill-accent",
  image: "fill-image",
};

/** What a background or alignment variant has to look like to be one. */
function styleVariants(draft: DraftSpec): DraftSpec {
  const elements = draft.elements.map((el) => {
    const styleWhen = el.styleWhen.map((w) => {
      const [kind, name] = w.when.source.split(".");
      if (kind !== "variant" || w.when.op !== "equals") return w;
      const fill = /background|^bg|fill/i.test(name)
        ? FILLS[w.when.value]
        : undefined;
      if (fill) {
        const rest = w.style.filter(
          (s) => !/^(surface|muted-surface|highlight|fill-)/.test(s),
        );
        return { ...w, style: [...rest, fill] };
      }
      if (/align/i.test(name) && /^(left|start)$/.test(w.when.value))
        return {
          ...w,
          style: [...new Set<Style>([...w.style, "items-start"])],
        };
      return w;
    });
    // A heading with its text and button reads top to bottom, not in columns.
    const children = draft.elements.filter((c) => c.parent === el.id);
    const banner =
      children.some((c) => /^h[234]$/.test(c.tag)) &&
      !children.some((c) => c.repeat !== null);
    const style = banner
      ? [
          ...new Set(
            el.style.map((s): Style => (/^grid-/.test(s) ? "stack" : s)),
          ),
        ]
      : el.style;
    return { ...el, style, styleWhen };
  });
  const pictured = elements.some((el) =>
    [...el.style, ...el.styleWhen.flatMap((w) => w.style)].includes(
      "fill-image",
    ),
  );
  const named = [...draft.props, ...draft.variants, ...draft.states].some(
    (p) => p.name === "backgroundImage",
  );
  return {
    ...draft,
    elements,
    props:
      pictured && !named
        ? [
            ...draft.props,
            {
              name: "backgroundImage",
              type: "string",
              description: "Image address. Empty shows a placeholder.",
              defaultJson: '""',
              itemFields: [],
            },
          ]
        : draft.props,
  };
}

/**
 * A background picture written a second time as an img shows twice and pushes
 * the text below it. The img goes. A wrapper that was only there to sit on
 * the picture then shows with every background, without a panel of its own.
 */
function singlePicture(draft: DraftSpec): DraftSpec {
  const byId = new Map(draft.elements.map((el) => [el.id, el]));
  const pictured = (el: SpecElement) =>
    el.style.includes("fill-image") ||
    el.styleWhen.some((w) => w.style.includes("fill-image"));
  const behind = (el: SpecElement) => {
    const seen = new Set<SpecElement>([el]);
    let above = byId.get(el.parent ?? "");
    while (above && !seen.has(above)) {
      if (pictured(above)) return above;
      seen.add(above);
      above = byId.get(above.parent ?? "");
    }
  };
  const doubled = new Map(
    draft.elements.flatMap((el) => {
      const background =
        el.tag === "img" &&
        el.attributes.some(
          (a) => a.name === "src" && a.value === "{props.backgroundImage}",
        ) &&
        behind(el);
      return background ? [[el, background] as const] : [];
    }),
  );
  if (!doubled.size) return draft;
  const same = (a: unknown, b: unknown) =>
    JSON.stringify(a) === JSON.stringify(b);
  const kept = draft.elements.filter((el) => !doubled.has(el));
  const elements = kept.map((el) => {
    const background = byId.get(el.parent ?? "");
    const only =
      background &&
      [...doubled.values()].includes(background) &&
      kept.filter((c) => c.parent === el.parent).length === 1 &&
      background.styleWhen.some(
        (w) => w.style.includes("fill-image") && same(w.when, el.showIf),
      );
    return only
      ? {
          ...el,
          showIf: null,
          style: el.style.filter((s) => !/surface|highlight/.test(s)),
        }
      : el;
  });
  return { ...draft, elements };
}

export const repairDraft = (draft: DraftSpec): DraftSpec =>
  singlePicture(styleVariants(joinVariants(draft)));
