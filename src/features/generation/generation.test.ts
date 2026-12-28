// @vitest-environment node
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { afterAll, describe, expect, it, vi } from "vitest";
import { AIError, type AIProvider } from "@/server/ai/types";
import { element, pricingDraft } from "@/test/fixtures/pricing-spec";
import { resolveStack } from "./adapters/registry";
import type { Selection } from "./adapters/types";
import { compileSpec, generateComponent } from "./orchestrator";
import { validateBuild } from "./package-files";

const OUT = path.resolve("src/test/.generated");
afterAll(() => rmSync(OUT, { recursive: true, force: true }));

const TS: Selection = {
  framework: "react",
  language: "ts",
  css: "tailwind",
  library: "none",
};
const PROMPT = "A pricing card with three tiers and a billing toggle";
const usage = { inputTokens: 10, outputTokens: 20 };

function provider(...results: (unknown | Error)[]) {
  const generateStructured = vi.fn<AIProvider["generateStructured"]>(
    async () => {
      const next = results.shift();
      if (next instanceof Error) throw next;
      return { data: next, model: "fake", usage };
    },
  );
  return { id: "fake", generateStructured };
}
const ok = (spec = pricingDraft()) => ({
  outcome: "ok",
  reason: "",
  requirements: ["Three tiers"],
  spec,
});

function typeErrors(file: string): string[] {
  const program = ts.createProgram([file], {
    strict: true,
    noEmit: true,
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ES2022,
    lib: ["lib.es2022.d.ts", "lib.dom.d.ts"],
    skipLibCheck: true,
  });
  return ts
    .getPreEmitDiagnostics(program)
    .map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n"));
}

function write(name: string, content: string): string {
  mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, name);
  writeFileSync(file, content);
  return file;
}

describe("generation", () => {
  it("turns a specification into TypeScript that type-checks and renders", async () => {
    const stages: string[] = [];
    const result = await generateComponent({
      prompt: PROMPT,
      selection: TS,
      provider: provider(ok()),
      onStage: (s) => stages.push(s),
    });

    expect(stages).toEqual(["interpret", "validate", "generate", "build"]);
    expect(result.files.map((f) => f.path)).toEqual([
      "PricingTable.tsx",
      "README.md",
    ]);
    expect(result.spec.dependencies.map((d) => d.name)).toEqual([
      "react",
      "tailwindcss",
    ]);
    const file = write(result.files[0].path, result.files[0].content);
    expect(typeErrors(file)).toEqual([]);

    const { PricingTable } = await import(/* @vite-ignore */ file);
    const html = renderToStaticMarkup(createElement(PricingTable, {}));
    expect(html).toContain("Recommended");
    expect(html).toContain("$12 / month");
    expect(html).not.toContain("/ year");
    expect(html).toContain("<li>Unlimited</li><li>Support</li>");
  });

  it("produces JavaScript without type syntax that still renders", async () => {
    const result = await generateComponent({
      prompt: PROMPT,
      selection: { ...TS, language: "js" },
      provider: provider(ok()),
    });
    const [main] = result.files;
    expect(main.path).toBe("PricingTable.jsx");
    expect(main.content).not.toMatch(/interface |: string|useState</);
    const file = write("PricingTableJs.jsx", main.content);
    const mod = await import(/* @vite-ignore */ file);
    expect(renderToStaticMarkup(createElement(mod.default, {}))).toContain(
      "Choose Pro",
    );
  });

  it("marks the chosen item in a repeated set of options", async () => {
    const draft = pricingDraft();
    const button = draft.elements.find((e) => e.onClick)!;
    Object.assign(button, {
      text: "{item.name}",
      repeat: "props.tiers",
      attributes: [],
      onClick: { type: "setState", target: "billing", value: "{item.name}" },
      styleWhen: [
        {
          when: { source: "state.billing", op: "equals", value: "{item.name}" },
          style: ["selected"],
        },
      ],
    });
    // An element that only shows an empty prop leaves nothing behind.
    draft.props.push({
      name: "note",
      type: "string",
      description: "A note",
      defaultJson: '""',
      itemFields: [],
    });
    draft.elements.push(
      element({
        id: "note",
        parent: draft.elements[0].id,
        tag: "p",
        text: "{props.note}",
        style: ["bordered"],
      }),
    );
    const result = await generateComponent({
      prompt: PROMPT,
      selection: TS,
      provider: provider(ok(draft)),
    });
    const code = result.files[0].content;
    expect(code).not.toContain('"{item.name}"');
    expect(code).toContain(
      "aria-pressed={String(billing) === String(item.name)}",
    );
    expect(code).toContain("{Boolean(note) ? (");
    const file = write("Choices.tsx", code);
    expect(typeErrors(file)).toEqual([]);
  });

  it("disables buttons and spans the grid while loading", async () => {
    const draft = pricingDraft();
    draft.elements[0].style = ["grid-2"];
    draft.props.push({
      name: "loading",
      type: "boolean",
      description: "Busy",
      defaultJson: "false",
      itemFields: [],
    });
    draft.elements.push(
      element({
        id: "busy",
        parent: draft.elements[0].id,
        tag: "span",
        style: ["spinner"],
        showIf: { source: "props.loading", op: "truthy", value: "" },
      }),
    );
    const result = await generateComponent({
      prompt: PROMPT,
      selection: TS,
      provider: provider(ok(draft)),
    });
    const code = result.files[0].content;
    expect(code).toContain("disabled={loading}");
    expect(code).toContain('style={{ gridColumn: "1 / -1" }}');
    expect(typeErrors(write("Busy.tsx", code))).toEqual([]);
  });

  it("keeps hostile strings as text", async () => {
    const draft = pricingDraft();
    const nasty = '"}</h3><script>alert(1)</script>{`${process.env.X}` */';
    draft.elements.find((e) => e.id === "title")!.text = `${nasty} {item.name}`;
    draft.purpose = "*/ alert(1) //";
    const result = await generateComponent({
      prompt: PROMPT,
      selection: TS,
      provider: provider(ok(draft)),
    });
    const file = write("Hostile.tsx", result.files[0].content);
    expect(typeErrors(file)).toEqual([]);
    const mod = await import(/* @vite-ignore */ file);
    const html = renderToStaticMarkup(createElement(mod.default, {}));
    expect(html).not.toContain("<script>");
    expect(html).toContain("${process.env.X}");
  });

  it("asks once for a repair, then succeeds", async () => {
    const broken = pricingDraft();
    broken.elements[2].parent = "missing";
    const fake = provider(ok(broken), ok());
    const result = await generateComponent({
      prompt: PROMPT,
      selection: TS,
      provider: fake,
    });
    expect(fake.generateStructured).toHaveBeenCalledTimes(2);
    expect(fake.generateStructured.mock.calls[1][0].user).toContain(
      "must be listed before",
    );
    expect(result.usage).toEqual({ inputTokens: 20, outputTokens: 40 });
  });

  it.each([
    [
      "invalid output twice",
      [{ nonsense: true }, { nonsense: true }],
      "invalid_spec",
    ],
    [
      "an unsupported request",
      [
        {
          outcome: "unsupported",
          reason: "That is a whole app.",
          requirements: [],
          spec: null,
        },
      ],
      "unsupported",
    ],
    ["a provider rate limit", [new AIError("rate_limited")], "rate_limited"],
    ["a timeout", [new AIError("timeout")], "timeout"],
    [
      "a cut-off reply",
      [new AIError("incomplete_output")],
      "incomplete_output",
    ],
  ])("rejects %s", async (_, results, code) => {
    await expect(
      generateComponent({
        prompt: PROMPT,
        selection: TS,
        provider: provider(...results),
      }),
    ).rejects.toMatchObject({ code });
  });

  it("blocks unsupported stacks before calling the AI", async () => {
    const fake = provider();
    await expect(
      generateComponent({
        prompt: PROMPT,
        selection: { ...TS, css: "bootstrap", library: "mui" },
        provider: fake,
      }),
    ).rejects.toMatchObject({ code: "unsupported_stack" });
    expect(fake.generateStructured).not.toHaveBeenCalled();
    expect(resolveStack({ ...TS, framework: "toString" })).toBeNull();
  });

  it("fails the build check on broken code or undeclared imports", () => {
    expect(() =>
      validateBuild("a.tsx", "export const A = () => <div>"),
    ).toThrow("build_failed");
    expect(() =>
      validateBuild("a.tsx", 'import x from "left-pad";\nexport default x;'),
    ).toThrow("build_failed");
  });
});

describe("variants that were wired to nothing", () => {
  it("are connected, filled, aligned and stacked", async () => {
    const draft = pricingDraft();
    draft.variants = [
      { name: "background", options: ["solid", "image"], default: "solid" },
      { name: "align", options: ["center", "left"], default: "center" },
    ];
    draft.states = [
      {
        name: "variantBg",
        type: "string",
        initialJson: '"solid"',
        description: "",
      },
    ];
    const look = (
      source: string,
      value: string,
      style: "muted-surface" | "highlight",
    ) => ({
      when: { source, op: "equals" as const, value },
      style: [style],
    });
    draft.elements = [
      element({
        id: "root",
        parent: null,
        tag: "section",
        style: ["grid-2"],
        styleWhen: [
          look("state.variantBg", "solid", "muted-surface"),
          look("state.variantBg", "image", "highlight"),
          {
            when: { source: "variant.align", op: "equals", value: "left" },
            style: [],
          },
        ],
      }),
      element({ id: "h", parent: "root", tag: "h2", text: "Join" }),
      element({
        id: "p",
        parent: "root",
        tag: "p",
        text: "News",
        style: ["muted"],
      }),
    ];
    draft.props = [];
    draft.name = "Banner";
    const { files } = await compileSpec(draft, TS);
    const file = write("Banner.tsx", files[0].content);
    expect(typeErrors(file)).toEqual([]);
    const mod = await import(/* @vite-ignore */ file);
    const html = (props: object) =>
      renderToStaticMarkup(createElement(mod.default, props));
    expect(html({})).toContain("background:#4338ca");
    expect(html({})).not.toContain("grid");
    expect(html({ align: "left" })).toContain("items-start");
    const pictured = html({
      background: "image",
      backgroundImage: "https://x.test/a.png",
    });
    expect(pictured).toContain("https://x.test/a.png");
    expect(pictured).not.toContain("background:#4338ca");
  });
});
