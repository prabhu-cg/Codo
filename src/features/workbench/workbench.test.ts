import { showsImage, stateChoices } from "./inspector";
// @vitest-environment node
import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  compileSpec,
  refineComponent,
} from "@/features/generation/orchestrator";
import { normaliseSpec } from "@/features/generation/normalise";
import { repairDraft } from "@/features/generation/repair";
import { applyChanges, removals } from "@/features/generation/patch";
import { compileComponent } from "@/preview-runtime/compile";
import { forcedSelector } from "@/preview-runtime/force";
import type { AIProvider } from "@/server/ai/types";
import { element, pricingDraft } from "@/test/fixtures/pricing-spec";
import { applyValues } from "./defaults";
import { frameSize } from "./preview";
import { frameMessageSchema } from "./protocol";
import { showState, withInitialState } from "./states";

const selection = {
  framework: "react",
  language: "ts" as const,
  css: "tailwind",
  library: "none",
};
const pricing = () => normaliseSpec(pricingDraft());
const modules = { react: React, "react/jsx-runtime": jsxRuntime };
const noChanges = {
  elements: [],
  removeElements: [],
  props: [],
  removeProps: [],
  variants: [],
  removeVariants: [],
  states: [],
  removeStates: [],
  tokens: null,
  accessibility: [],
  keyboard: [],
  responsive: [],
  interactions: [],
};
const addLoading = {
  ...noChanges,
  props: [
    {
      name: "loading",
      type: "boolean" as const,
      description: "Shows a spinner",
      defaultJson: "false",
      itemFields: [],
    },
  ],
  elements: [
    {
      after: null,
      element: element({
        id: "spin",
        parent: pricingDraft().elements[0].id,
        tag: "span",
        style: ["spinner"],
        showIf: { source: "props.loading", op: "truthy", value: "" },
      }),
    },
  ],
};

const markup = (code: string, props: object = {}) =>
  renderToStaticMarkup(
    React.createElement(
      compileComponent(code, modules) as React.FC,
      props as never,
    ),
  );

describe("refinement", () => {
  it("changes only what it names and keeps approved requirements", async () => {
    const base = await compileSpec(pricing(), selection);
    const generateStructured = vi.fn<AIProvider["generateStructured"]>(
      async () => ({
        data: {
          outcome: "ok",
          requirements: ["Shows a loading spinner"],
          changes: {
            // As a model might send it: empty values left out.
            props: addLoading.props,
            elements: addLoading.elements,
          },
        },
        model: "fake",
        usage: { inputTokens: 1, outputTokens: 1 },
      }),
    );
    const result = await refineComponent({
      instruction: "Add a loading state",
      spec: base.spec,
      requirements: ["Three tiers"],
      selection,
      provider: { id: "fake", generateStructured },
    });

    expect(result.requirements).toEqual([
      "Three tiers",
      "Shows a loading spinner",
    ]);
    expect(removals(base.spec, result.spec)).toEqual([]);
    for (const el of base.spec.elements)
      expect(result.spec.elements).toContainEqual(el);
    const code = result.files[0].content;
    expect(markup(code)).not.toContain("animate-spin");
    expect(markup(code, { loading: true })).toContain("animate-spin");

    const [request] = generateStructured.mock.calls[0];
    expect(request.user).toContain("- Three tiers");
    expect(request.user).toContain("Change: Add a loading state");
    expect(request.maxOutputTokens).toBe(3000);
  });

  it("removes an element with its children and reports it", () => {
    const spec = pricingDraft();
    const after = applyChanges(spec, {
      ...noChanges,
      removeElements: ["toggle"],
    });
    expect(after.elements.map((e) => e.id)).not.toContain("toggle");
    expect(after.elements.some((e) => e.parent === "toggle")).toBe(false);
    expect(removals(spec, after)[0]).toMatch(/\d+ elements/);
  });

  it("rejects an icon that is not inside anything", async () => {
    const draft = pricing();
    draft.elements.push(
      element({
        id: "lonely",
        parent: draft.elements[0].id,
        tag: "span",
        style: ["icon-arrow"],
      }),
    );
    await expect(compileSpec(draft, selection)).rejects.toThrow("invalid_spec");
  });

  it("draws trailing icons and compact buttons", async () => {
    const draft = pricing();
    const button = draft.elements.find((e) => e.tag === "button")!;
    button.style = ["button-primary", "compact", "icon-arrow"];
    button.styleWhen = [];
    const { files } = await compileSpec(draft, selection);
    const html = markup(files[0].content);
    expect(html).toContain("<svg aria-hidden");
    expect(html).toContain("py-1");
  });
});

describe("states", () => {
  it("offers only the states the component has", async () => {
    const { spec, files } = await compileSpec(
      applyChanges(pricing(), addLoading),
      selection,
    );
    const input = { code: files[0].content, values: {} };
    expect(showState("loading", spec, input)?.values.loading).toBe(true);
    expect(showState("empty", spec, input)?.values.tiers).toEqual([]);
    expect(showState("hover", spec, input)?.force).toBe("hover");
    expect(showState("disabled", spec, input)?.force).toBe("disabled");
    expect(showState("success", spec, input)).toBeNull();
  });

  it("starts a component in another state", async () => {
    const { files } = await compileSpec(pricing(), selection);
    const code = withInitialState(files[0].content, "billing", "annual");
    expect(code).not.toBe(files[0].content);
    expect(markup(code)).toContain("$120 / year");
    expect(withInitialState(code, "missing", 1)).toBe(code);
  });

  it("forces pseudo-states without touching class names", () => {
    expect(forcedSelector(".btn:hover, a:focus-visible", "hover")).toBe(
      ".btn:is(:hover,[data-codo-hover]), a:focus-visible",
    );
    expect(forcedSelector(".hover\\:underline:hover", "hover")).toBe(
      ".hover\\:underline:is(:hover,[data-codo-hover])",
    );
    expect(forcedSelector("&:focus-visible, &:focus-within", "focus")).toBe(
      "&:is(:focus-visible,[data-codo-focus]), &:focus-within",
    );
  });
});

describe("preview and defaults", () => {
  it("refuses imports other than React", () => {
    expect(() =>
      compileComponent('import x from "fs"; export default () => x;', modules),
    ).toThrow('can\'t import "fs"');
  });

  it("rejects messages the frame is not meant to send", () => {
    expect(
      frameMessageSchema.safeParse({ type: "navigate", url: "/app" }).success,
    ).toBe(false);
    expect(
      frameMessageSchema.safeParse({
        type: "error",
        id: 1,
        message: "x".repeat(501),
      }).success,
    ).toBe(false);
  });

  it("writes chosen values into the specification", async () => {
    const draft = pricingDraft();
    const next = applyValues(draft, { tiers: [], unknown: 1 });
    expect(next.props.find((p) => p.name === "tiers")?.defaultJson).toBe("[]");
    expect(next.props).toHaveLength(draft.props.length);
  });
});

describe("background image", () => {
  const spec = {
    variants: [
      {
        name: "backgroundStyle",
        options: ["solid", "image"],
        default: "solid",
      },
    ],
  } as never;

  it("is asked for only while the variant picks an image", () => {
    expect(showsImage(spec, {})).toBe(false);
    expect(showsImage(spec, { backgroundStyle: "image" })).toBe(true);
    expect(showsImage(spec, { backgroundStyle: "solid" })).toBe(false);
  });
});

describe("background picture", () => {
  it("is drawn once, with its text shown on every background", () => {
    const when = {
      source: "variant.backgroundStyle",
      op: "equals",
      value: "image",
    };
    const base = { showIf: null, attributes: [], style: [], styleWhen: [] };
    const repaired = repairDraft({
      ...noChanges,
      props: [],
      variants: [],
      states: [],
      elements: [
        {
          ...base,
          id: "root",
          parent: null,
          tag: "div",
          styleWhen: [{ when, style: ["fill-image"] }],
        },
        {
          ...base,
          id: "picture",
          parent: "root",
          tag: "img",
          showIf: when,
          attributes: [{ name: "src", value: "{props.backgroundImage}" }],
        },
        {
          ...base,
          id: "text",
          parent: "root",
          tag: "div",
          showIf: when,
          style: ["stack", "muted-surface"],
        },
      ],
    } as never);
    expect(repaired.elements.map((el) => el.id)).toEqual(["root", "text"]);
    expect(repaired.elements[1]).toMatchObject({
      showIf: null,
      style: ["stack"],
    });
  });
});

describe("preview frame size", () => {
  const base = {
    width: 0,
    height: 520,
    available: 1000,
    content: 384,
    zoom: null,
    code: "",
  };

  it("fills the width and follows the content's height", () => {
    expect(frameSize(base)).toEqual({ width: 1000, height: 432, scale: 1 });
    for (const zoom of [0.5, 1.25])
      expect(frameSize({ ...base, zoom })).toEqual({
        width: 1000,
        height: 432,
        scale: zoom,
      });
  });

  it("keeps a set height for screen-sized content", () => {
    expect(frameSize({ ...base, code: "min-h-screen" }).height).toBe(520);
  });

  it("fits a set viewport", () => {
    expect(frameSize({ ...base, width: 1250, height: 720 })).toEqual({
      width: 1250,
      height: 720,
      scale: 0.8,
    });
  });
});

describe("state choices", () => {
  it("lists what the component's buttons can set", () => {
    const spec = { ...pricingDraft(), specVersion: "1.0", dependencies: [] };
    expect(
      stateChoices(spec as never, "billing", {}).map((c) => c.value),
    ).toEqual(["monthly", "annual"]);
    expect(stateChoices(spec as never, "nothing", {})).toEqual([]);
  });
});

describe("state-controlled properties", () => {
  const draft = pricingDraft();
  const add = (name: string, type: "boolean" | "string", json: string) =>
    draft.props.push({
      name,
      type,
      description: "",
      defaultJson: json,
      itemFields: [],
    });
  add("error", "boolean", "true");
  add("errorMessage", "string", '""');
  const spec = { ...draft, specVersion: "1.0", dependencies: [] } as never;
  const edits = { code: "", values: { errorMessage: "No network" } };

  it("are off unless their state button is chosen", () => {
    expect(showState("default", spec, edits)?.values.error).toBe(false);
    expect(showState("error", spec, edits)?.values).toMatchObject({
      error: true,
      errorMessage: "No network",
    });
  });
});
