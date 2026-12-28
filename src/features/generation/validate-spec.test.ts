import { describe, expect, it } from "vitest";
import { element, pricingDraft } from "@/test/fixtures/pricing-spec";
import { componentName, normaliseSpec, tidyDraft } from "./normalise";
import { parsePrompt } from "./prompt";
import {
  draftSpecSchema,
  interpretationJsonSchema,
  type DraftSpec,
} from "./spec";
import { validateSpec } from "./validate-spec";

const errorsAfter = (change: (d: DraftSpec) => void) => {
  const draft = pricingDraft();
  change(draft);
  return validateSpec(draft).join("\n");
};
const add = (partial: Parameters<typeof element>[0]) => (d: DraftSpec) =>
  void d.elements.push(element(partial));

describe("specification", () => {
  it("accepts the reference component", () => {
    expect(draftSpecSchema.safeParse(pricingDraft()).success).toBe(true);
    expect(validateSpec(pricingDraft())).toEqual([]);
  });

  it("rejects fields the schema does not define", () => {
    expect(
      draftSpecSchema.safeParse({ ...pricingDraft(), script: "x" }).success,
    ).toBe(false);
  });

  it.each<[string, (d: DraftSpec) => void, RegExp]>([
    [
      "unknown reference",
      add({ id: "x", parent: "root", tag: "p", text: "{props.nope}" }),
      /unknown or unusable "props.nope"/,
    ],
    [
      "item outside a repeat",
      add({ id: "x", parent: "root", tag: "p", text: "{item.name}" }),
      /item.name/,
    ],
    [
      "code as a name",
      (d) => void (d.props[0].name = "a;alert(1)"),
      /camelCase identifier/,
    ],
    ["reserved name", (d) => void (d.states[0].name = "class"), /reserved/],
    [
      "orphan element",
      add({ id: "x", parent: "later", tag: "p" }),
      /listed before/,
    ],
    [
      "duplicate id",
      add({ id: "root", parent: "root", tag: "p" }),
      /used twice/,
    ],
    [
      "unlabelled input",
      add({ id: "x", parent: "root", tag: "input" }),
      /label/,
    ],
    [
      "nameless button",
      add({ id: "x", parent: "root", tag: "button" }),
      /visible text or aria-label/,
    ],
    [
      "click on a div",
      add({
        id: "x",
        parent: "root",
        tag: "div",
        onClick: { type: "emit", target: "onSelect", value: "" },
      }),
      /only button or a/,
    ],
    [
      "script URL",
      add({
        id: "x",
        parent: "root",
        tag: "a",
        text: "Go",
        attributes: [{ name: "href", value: "javascript:alert(1)" }],
      }),
      /URL/,
    ],
    [
      "script URL in a list default",
      (d) =>
        void (d.props[0].defaultJson = d.props[0].defaultJson.replace(
          "$5",
          "java\\tscript:alert(1)",
        )),
      /not allowed/,
    ],
    [
      "script URL set by an action",
      (d) => void (d.elements[2].onClick!.value = "javascript:alert(1)"),
      /not allowed/,
    ],
    [
      "wrong default type",
      (d) => void (d.props[0].defaultJson = '[{"name":1}]'),
      /itemFields/,
    ],
    [
      "bad state value",
      (d) => void (d.states[0].initialJson = "monthly"),
      /initialJson/,
    ],
  ])("rejects %s", (_, change, message) => {
    expect(errorsAfter(change)).toMatch(message);
  });

  it("sends providers a strict schema without unenforceable keywords", () => {
    const json = JSON.stringify(interpretationJsonSchema());
    expect(json).not.toMatch(/maxLength|minItems|\$schema/);
    expect(json).toContain('"additionalProperties":false');
    // Every declared property must be required for strict mode.
    const check = (node: unknown): void => {
      if (!node || typeof node !== "object") return;
      const o = node as { properties?: object; required?: string[] };
      if (o.properties)
        expect(o.required?.sort()).toEqual(Object.keys(o.properties).sort());
      Object.values(node).forEach(check);
    };
    check(interpretationJsonSchema());
  });
});

describe("deterministic processing", () => {
  it("normalises component names", () => {
    expect(componentName("pricing table")).toBe("PricingTable");
    expect(componentName("3d card!")).toBe("Component3dCard");
    expect(componentName("component")).toBe("CustomComponent");
    expect(normaliseSpec(pricingDraft()).name).toBe("PricingTable");
  });

  it("rejects prompts that are too short or long, and strips control characters", () => {
    expect(() => parsePrompt("button")).toThrow("invalid_prompt");
    expect(() => parsePrompt("a ".repeat(900))).toThrow("invalid_prompt");
    expect(parsePrompt("  A small\u0000 blue    button  ")).toBe(
      "A small blue button",
    );
  });
});

it("tidies harmless slips but nothing that changes behaviour", () => {
  const draft = pricingDraft() as unknown as Record<string, unknown>;
  delete draft.validationRequirements;
  (draft.elements as { style: string[] }[])[0].style.push("margin-top");
  const tidied = tidyDraft({ spec: draft }) as { spec: unknown };
  expect(draftSpecSchema.safeParse(tidied.spec).success).toBe(true);
  delete draft.elements;
  expect(
    draftSpecSchema.safeParse(
      (tidyDraft({ spec: draft }) as { spec: unknown }).spec,
    ).success,
  ).toBe(false);
});

it("requires a form to have a submit button", () => {
  const draft = pricingDraft();
  draft.elements.push(element({ id: "x", parent: "root", tag: "form" }));
  expect(validateSpec(draft).join()).toMatch(/submit/);
});
