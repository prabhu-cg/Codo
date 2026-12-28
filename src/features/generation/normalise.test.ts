import { describe, expect, it } from "vitest";
import { element } from "@/test/fixtures/pricing-spec";
import { tidyDraft } from "./normalise";
import { type DraftSpec, draftSpecSchema } from "./spec";
import { validateSpec } from "./validate-spec";

/** A sign-up form with the slips a real model made. */
const reply = () => ({
  spec: {
    name: "sign up form",
    purpose: "Create an account",
    description: "Name, email and terms.",
    props: [
      {
        name: "onSubmit",
        type: "event",
        description: "Sent",
        defaultJson: "",
        itemFields: [],
      },
    ],
    variants: [],
    states: [],
    tokens: { accent: "indigo", radius: "small" },
    elements: [
      element({
        id: "form",
        parent: null,
        tag: "form",
        attributes: [{ name: "type", value: "submit" }],
      }),
      element({
        id: "name",
        parent: "form",
        tag: "input",
        bind: "fullName",
        attributes: [
          { name: "aria-label", value: "Name" },
          { name: "disabled", value: "{props.loading}" },
        ],
      }),
      element({
        id: "terms",
        parent: "form",
        tag: "input",
        bind: "state.agreed",
        attributes: [
          { name: "type", value: "checkbox" },
          { name: "aria-label", value: "I agree" },
        ],
      }),
      element({
        id: "failed",
        parent: "form",
        tag: "p",
        text: "{props.errorMessage}",
        showIf: { source: "props.error", op: "truthy", value: "" },
      }),
      element({
        id: "send",
        parent: "form",
        tag: "button",
        text: "Sign up",
        onClick: { type: "emit", target: "onSubmit", value: "" },
        attributes: [{ name: "type", value: "submit" }],
      }),
    ],
  },
});

const tidied = (input: unknown) =>
  draftSpecSchema.parse((tidyDraft(input) as { spec: unknown }).spec);

describe("tidyDraft", () => {
  it("repairs slips that don't change what the component does", () => {
    const draft: DraftSpec = tidied(reply());
    expect(validateSpec(draft)).toEqual([]);
    expect(draft.elements[0].attributes).toEqual([]);
    expect(draft.props.map((p) => [p.name, p.type])).toEqual([
      ["onSubmit", "event"],
      ["loading", "boolean"],
      ["error", "boolean"],
      ["errorMessage", "string"],
    ]);
    expect(draft.states.map((s) => [s.name, s.initialJson])).toEqual([
      ["fullName", '""'],
      ["agreed", "false"],
    ]);
  });

  it("still rejects names it can't know the meaning of", () => {
    const input = reply();
    input.spec.elements[3].text = "{props.subtitle}";
    expect(validateSpec(tidied(input)).join()).toContain("props.subtitle");
  });

  it("moves a condition declared as state to the props that read it", () => {
    const input = reply();
    Object.assign(input.spec, {
      states: ["loading", "error", "errorMessage"].map((name) => ({
        name,
        type: name === "errorMessage" ? "string" : "boolean",
        initialJson: name === "errorMessage" ? '""' : "false",
        description: "",
      })),
    });
    const draft = tidied(input);
    expect(validateSpec(draft)).toEqual([]);
    expect(draft.states.map((s) => s.name)).toEqual(["fullName", "agreed"]);
    expect(draft.props.map((p) => p.name)).toContain("loading");
  });

  it("moves bound fields declared as props to state, with their reads", () => {
    const input = reply();
    input.spec.props.push({
      name: "fullName",
      type: "string",
      description: "Name",
      defaultJson: '"Sam"',
      itemFields: [],
    });
    input.spec.elements[3].text = "Hello {props.fullName}";
    const draft = tidied(input);
    expect(validateSpec(draft)).toEqual([]);
    expect(draft.states.find((s) => s.name === "fullName")?.initialJson).toBe(
      '"Sam"',
    );
    expect(draft.elements[3].text).toBe("Hello {state.fullName}");
  });
});

describe("attribute values quoted twice", () => {
  it("are unquoted before validation", () => {
    const reply = tidyDraft({
      spec: {
        elements: [
          { tag: "button", attributes: [{ name: "type", value: '"button"' }] },
        ],
      },
    }) as { spec: { elements: { attributes: { value: string }[] }[] } };
    expect(reply.spec.elements[0].attributes[0].value).toBe("button");
  });
});

describe("a button written inside a link", () => {
  it("becomes one link, without invented attributes", () => {
    const reply = tidyDraft({
      spec: {
        elements: [
          {
            id: "link",
            parent: null,
            tag: "a",
            attributes: [
              { name: "href", value: "#go" },
              { name: "target", value: "_blank" },
            ],
          },
          {
            id: "cta",
            parent: "link",
            tag: "button",
            text: "Go",
            style: ["button-primary"],
            attributes: [{ name: "type", value: "button" }],
          },
        ],
      },
    }) as { spec: { elements: Record<string, unknown>[] } };
    expect(reply.spec.elements).toHaveLength(1);
    expect(reply.spec.elements[0]).toMatchObject({
      tag: "a",
      text: "Go",
      style: ["button-primary"],
      attributes: [{ name: "href", value: "#go" }],
    });
  });
});
