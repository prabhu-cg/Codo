import {
  type DraftSpec,
  type SpecElement,
  STYLES,
  type Style,
} from "@/features/generation/spec";
import { element } from "./pricing-spec";

/** One element per style, plus the controls, so every adapter branch is used. */
export function everyStyleDraft(): DraftSpec {
  const tagFor = (style: Style): SpecElement["tag"] =>
    style.startsWith("button-") || style === "compact"
      ? "button"
      : style === "field"
        ? "input"
        : style === "list-plain"
          ? "ul"
          : style === "badge" ||
              style === "spinner" ||
              style.startsWith("icon-")
            ? "span"
            : "div";
  const styled = STYLES.map((style) => {
    const tag = tagFor(style);
    const named = tag === "input";
    return element({
      id: `s-${style}`,
      parent: "root",
      tag,
      text:
        tag === "div" || tag === "button" || style === "badge" ? style : null,
      style:
        style === "compact"
          ? ["button-primary", "compact"]
          : style.startsWith("icon-")
            ? ["row", style]
            : [style],
      attributes: named ? [{ name: "aria-label", value: style }] : [],
    });
  });
  const control = (
    id: string,
    tag: SpecElement["tag"],
    rest: Partial<SpecElement> = {},
  ) => element({ id, parent: "root", tag, ...rest });
  const toggle = {
    type: "toggleState",
    target: "open",
    value: "",
  } as const;
  const whenOpen = { source: "state.open", op: "truthy", value: "" } as const;

  return {
    name: "button",
    purpose: "Exercise every style",
    description: "Every style and control, to check the adapters.",
    props: [
      {
        name: "onSave",
        type: "event",
        description: "Saved",
        defaultJson: "",
        itemFields: [],
      },
    ],
    variants: [],
    states: [
      { name: "open", type: "boolean", initialJson: "true", description: "" },
      { name: "email", type: "string", initialJson: '""', description: "" },
      { name: "notes", type: "string", initialJson: '""', description: "" },
      { name: "agree", type: "boolean", initialJson: "false", description: "" },
    ],
    elements: [
      element({
        id: "root",
        parent: null,
        tag: "form",
        style: ["stack", "gap-md", "surface", "pad-lg", "rounded"],
        attributes: [{ name: "aria-label", value: "Everything" }],
      }),
      ...styled,
      control("h2", "h2", { text: "Heading two" }),
      control("h3", "h3", { text: "Heading three", style: ["muted"] }),
      control("h4", "h4", { text: "Heading four" }),
      control("p", "p", { text: "Paragraph {state.email}" }),
      control("hr", "hr"),
      control("email", "input", {
        bind: "email",
        style: ["field"],
        attributes: [
          { name: "type", value: "email" },
          { name: "aria-label", value: "Email" },
          { name: "placeholder", value: "you@example.com" },
        ],
      }),
      control("notes", "textarea", {
        bind: "notes",
        style: ["field"],
        attributes: [{ name: "aria-label", value: "Notes" }],
      }),
      control("agree", "input", {
        bind: "agree",
        attributes: [
          { name: "type", value: "checkbox" },
          { name: "aria-label", value: "I agree" },
        ],
      }),
      control("link", "a", {
        text: "Help",
        attributes: [{ name: "href", value: "#help" }],
      }),
      control("linkButton", "a", {
        text: "Docs",
        style: ["button-secondary"],
        attributes: [{ name: "href", value: "#docs" }],
      }),
      control("avatar", "img", {
        style: ["avatar"],
        attributes: [
          { name: "alt", value: "Sam" },
          { name: "src", value: "data:image/gif;base64,R0lGODlhAQABAAAAACw=" },
        ],
      }),
      control("flip", "button", {
        text: "Show more",
        onClick: toggle,
        style: ["button-ghost"],
        styleWhen: [{ when: whenOpen, style: ["selected", "bold"] }],
        attributes: [{ name: "type", value: "button" }],
      }),
      control("status", "div", {
        text: "Open",
        showIf: whenOpen,
        styleWhen: [{ when: whenOpen, style: ["tone-success", "pad-sm"] }],
      }),
      control("save", "button", {
        text: "Save",
        onClick: { type: "emit", target: "onSave", value: "{state.email}" },
        style: ["button-primary"],
        attributes: [{ name: "type", value: "submit" }],
      }),
    ],
    tokens: { accent: "amber", radius: "none" },
    interactions: [],
    responsive: [],
    accessibility: [],
    keyboard: [],
    validationRequirements: [],
  };
}
