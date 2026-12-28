import type { DraftSpec, SpecElement } from "@/features/generation/spec";

export function element(
  partial: Partial<SpecElement> & Pick<SpecElement, "id" | "parent" | "tag">,
): SpecElement {
  return {
    text: null,
    repeat: null,
    showIf: null,
    onClick: null,
    bind: null,
    attributes: [],
    style: [],
    styleWhen: [],
    ...partial,
  };
}

const toggle = (id: string, label: string, value: string) =>
  element({
    id,
    parent: "toggle",
    tag: "button",
    text: label,
    onClick: { type: "setState", target: "billing", value },
    style: ["button-primary"],
    attributes: [{ name: "aria-pressed", value: "true" }],
    styleWhen: [
      {
        when: { source: "state.billing", op: "equals", value },
        style: ["selected"],
      },
    ],
  });

/** The example from the Phase 2 brief: tiers, a highlight and a billing toggle. */
export function pricingDraft(): DraftSpec {
  return {
    name: "pricing table",
    purpose: "Compare three plans",
    description:
      "Three tiers with a recommended plan and monthly or annual billing.",
    props: [
      {
        name: "tiers",
        type: "list",
        description: "Plans to show",
        defaultJson: JSON.stringify([
          {
            name: "Basic",
            monthly: "$5",
            annual: "$50",
            recommended: false,
            features: ["1 project"],
          },
          {
            name: "Pro",
            monthly: "$12",
            annual: "$120",
            recommended: true,
            features: ["Unlimited", "Support"],
          },
          {
            name: "Team",
            monthly: "$30",
            annual: "$300",
            recommended: false,
            features: ["SSO"],
          },
        ]),
        itemFields: [
          { name: "name", type: "string" },
          { name: "monthly", type: "string" },
          { name: "annual", type: "string" },
          { name: "recommended", type: "boolean" },
          { name: "features", type: "stringList" },
        ],
      },
      {
        name: "onSelect",
        type: "event",
        description: "A plan was chosen",
        defaultJson: "",
        itemFields: [],
      },
    ],
    variants: [{ name: "tone", options: ["plain", "boxed"], default: "boxed" }],
    states: [
      {
        name: "billing",
        type: "string",
        initialJson: '"monthly"',
        description: "Billing period",
      },
    ],
    elements: [
      element({
        id: "root",
        parent: null,
        tag: "section",
        style: ["stack", "gap-md"],
        attributes: [{ name: "aria-label", value: "Pricing" }],
      }),
      element({
        id: "toggle",
        parent: "root",
        tag: "div",
        style: ["segmented"],
        attributes: [
          { name: "role", value: "group" },
          { name: "aria-label", value: "Billing period" },
        ],
      }),
      toggle("monthly", "Monthly", "monthly"),
      toggle("annual", "Annual", "annual"),
      element({
        id: "grid",
        parent: "root",
        tag: "div",
        style: ["grid-3", "gap-md"],
      }),
      element({
        id: "card",
        parent: "grid",
        tag: "article",
        repeat: "props.tiers",
        style: ["surface", "bordered", "pad-lg", "stack"],
        styleWhen: [
          {
            when: { source: "item.recommended", op: "truthy", value: "" },
            style: ["highlight"],
          },
        ],
      }),
      element({
        id: "title",
        parent: "card",
        tag: "h3",
        text: "{item.name}",
        style: ["title"],
      }),
      element({
        id: "badge",
        parent: "card",
        tag: "span",
        text: "Recommended",
        showIf: { source: "item.recommended", op: "truthy", value: "" },
        style: ["badge"],
      }),
      element({
        id: "mPrice",
        parent: "card",
        tag: "p",
        text: "{item.monthly} / month",
        showIf: { source: "state.billing", op: "equals", value: "monthly" },
      }),
      element({
        id: "aPrice",
        parent: "card",
        tag: "p",
        text: "{item.annual} / year",
        showIf: { source: "state.billing", op: "equals", value: "annual" },
      }),
      element({ id: "features", parent: "card", tag: "ul" }),
      element({
        id: "feature",
        parent: "features",
        tag: "li",
        repeat: "item.features",
        text: "{item.entry}",
      }),
      element({
        id: "choose",
        parent: "card",
        tag: "button",
        text: "Choose {item.name}",
        onClick: { type: "emit", target: "onSelect", value: "{item.name}" },
        style: ["button-primary"],
      }),
    ],
    tokens: { accent: "indigo", radius: "large" },
    interactions: ["Switch billing period", "Choose a plan"],
    responsive: ["Cards stack on small screens"],
    accessibility: ["Toggle buttons sit in a labelled group"],
    keyboard: ["All controls are buttons"],
    validationRequirements: [],
  };
}
