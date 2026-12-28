// @vitest-environment node
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import * as chakra from "@chakra-ui/react";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { build } from "esbuild";
import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, describe, expect, it } from "vitest";
import { buildPackage } from "@/features/export/package";
import { resolveStack } from "@/features/generation/adapters/registry";
import { themeOptions } from "@/features/generation/adapters/mui";
import { normaliseSpec } from "@/features/generation/normalise";
import { compileSpec } from "@/features/generation/orchestrator";
import { formatSource } from "@/features/generation/package-files";
import { type ComponentSpec, SPEC_VERSION } from "@/features/generation/spec";
import { checkPackage } from "@/features/validation/check";
import { compileComponent } from "@/preview-runtime/compile";
import { everyStyleDraft } from "@/test/fixtures/every-style";
import { pricingDraft } from "@/test/fixtures/pricing-spec";
import { COMBINATIONS, type Selection } from "./registry";

const OUT = path.resolve("src/test/.generated-stacks");
afterAll(() => rmSync(OUT, { recursive: true, force: true }));

const supported: Selection[] = COMBINATIONS.filter(
  (c) => c.status !== "incompatible",
).flatMap(({ css, library }) =>
  (["ts", "js"] as const).map((language) => ({
    framework: "react",
    language,
    css,
    library,
  })),
);

async function modulesFor(selection: Selection, code: string) {
  const modules: Record<string, unknown> = {
    react: React,
    "react/jsx-runtime": jsxRuntime,
  };
  if (selection.library === "chakra") modules["@chakra-ui/react"] = chakra;
  for (const [, name] of code.matchAll(/from "(@mui\/material\/\w+)"/g))
    modules[name] = {
      __esModule: true,
      default: (await import(/* @vite-ignore */ name)).default,
    };
  return modules;
}

async function markup(selection: Selection, spec: ComponentSpec, code: string) {
  const component = compileComponent(
    code,
    await modulesFor(selection, code),
  ) as React.ComponentType;
  let element: React.ReactNode = React.createElement(component);
  if (selection.library === "mui")
    element = React.createElement(
      ThemeProvider,
      { theme: createTheme(themeOptions(spec.tokens)) },
      element,
    );
  if (selection.library === "chakra")
    element = jsxRuntime.jsx(chakra.ChakraProvider, {
      value: chakra.defaultSystem,
      children: element,
    });
  return renderToStaticMarkup(element);
}

/** The whole package must bundle, with only its peer dependencies outside. */
async function bundle(dir: string, files: Record<string, string>) {
  for (const [name, content] of Object.entries(files)) {
    const file = path.join(dir, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  const ext = Object.keys(files).some((f) => f.endsWith(".tsx"))
    ? "tsx"
    : "jsx";
  const peers = Object.keys(JSON.parse(files["package.json"]).peerDependencies);
  await build({
    entryPoints: [path.join(dir, `examples/Usage.${ext}`)],
    bundle: true,
    write: false,
    jsx: "automatic",
    logLevel: "silent",
    external: peers.flatMap((p) => [p, `${p}/*`]),
  });
}

async function packaged(selection: Selection, draft = pricingDraft()) {
  const stack = resolveStack(selection)!;
  const spec: ComponentSpec = {
    ...normaliseSpec(draft),
    specVersion: SPEC_VERSION,
    dependencies: [],
  };
  const [source] = stack.framework.generate(spec, stack);
  const code = await formatSource(source.content, stack.language);
  const files = await buildPackage({ spec, code, selection });
  const component = `src/${spec.name}.${stack.language.extension}`;
  return { stack, spec, code, files, component };
}

describe.each(supported)(
  "$css + $library ($language)",
  (selection: Selection) => {
    const name = `${selection.css}-${selection.library}-${selection.language}`;

    it.each([
      ["a pricing table", pricingDraft],
      ["every style and control", everyStyleDraft],
    ])(
      "packages %s that passes checks, renders and bundles",
      async (_, draft) => {
        const { stack, spec, code, files, component } = await packaged(
          selection,
          draft(),
        );
        const checks = checkPackage(files, component, stack.peerDependencies);
        expect(checks.map((c) => `${c.id}: ${c.status} ${c.detail}`)).toEqual(
          ["syntax", "imports", "types", "build"].map((id) => `${id}: passed `),
        );
        expect(await markup(selection, spec, code)).toContain("<");
        await bundle(path.join(OUT, name, spec.name), files);
      },
      120_000,
    );

    it("has the files a package needs", async () => {
      const { files, component, spec } = await packaged(selection);
      const manifest = JSON.parse(files["package.json"]);
      expect(Object.keys(files)).toEqual(
        expect.arrayContaining([
          "package.json",
          "README.md",
          `docs/${spec.name}.md`,
          component,
          selection.language === "ts" ? "src/index.ts" : "src/index.js",
          selection.language === "ts"
            ? "tsconfig.json"
            : `src/${spec.name}.d.ts`,
          selection.language === "ts"
            ? "examples/Usage.tsx"
            : "examples/Usage.jsx",
        ]),
      );
      expect(
        Object.keys(files).some((f) => f.startsWith("src/providers")),
      ).toBe(selection.library !== "none");
      expect("src/styles.css" in files).toBe(selection.css !== "none");
      expect(manifest.peerDependencies.react).toBeDefined();
      expect(manifest.dependencies).toBeUndefined();
      expect(files["README.md"]).toContain("npm install");
    });

    it("compiles through the generation pipeline", async () => {
      const { spec, files } = await compileSpec(
        normaliseSpec(pricingDraft()),
        selection,
      );
      expect(files.map((f) => f.path)).toEqual([
        `${spec.name}.${selection.language}x`,
        "README.md",
      ]);
    });
  },
);

describe("checks catch problems", () => {
  const selection = {
    framework: "react",
    language: "ts",
    css: "tailwind",
    library: "none",
  } as const;

  it.each([
    ["syntax", "export function X( {", "syntax"],
    [
      "an undeclared import",
      'import x from "lodash"; export default x;',
      "imports",
    ],
    [
      "a type error",
      "export function PricingTable(): number { return 'no'; }\nexport default PricingTable;",
      "types",
    ],
  ])("fails %s", async (_, code, id) => {
    const { files, component, stack } = await packaged(selection);
    const checks = checkPackage(
      { ...files, [component]: code },
      component,
      stack.peerDependencies,
    );
    expect(checks.find((c) => c.id === id)?.status).toBe("failed");
  });

  it("finds a missing import in JavaScript", async () => {
    const js = { ...selection, language: "js" } as const;
    const { files, component, stack } = await packaged(js);
    const checks = checkPackage(
      {
        ...files,
        [component]:
          "export function PricingTable() { const [a] = useState(1); return <p>{a}</p>; }\nexport default PricingTable;",
      },
      component,
      stack.peerDependencies,
    );
    expect(checks.find((c) => c.id === "types")?.detail).toContain("useState");
  });
});
