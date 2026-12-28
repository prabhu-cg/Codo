import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import type { PackageFiles } from "@/features/export/package";
import {
  importsOf,
  packageOf,
  syntaxErrors,
} from "@/features/generation/package-files";
import type { Check } from "./report";

/*
 * Checks a package without running it. Types come from a bundle of the
 * declarations of React and the supported libraries, built by `pnpm assets`,
 * so the server needs no installed copy of them.
 */
const ROOT = "/v";
const LIB = `${ROOT}/node_modules/typescript/lib`;
let bundle: Record<string, string> | null = null;
const parsed = new Map<string, ts.SourceFile>();

const declarations = () =>
  (bundle ??= JSON.parse(
    readFileSync(
      path.join(process.cwd(), "src/generated/type-bundle.json"),
      "utf8",
    ),
  ) as Record<string, string>);

function diagnose(files: PackageFiles, roots: string[], js: boolean) {
  const types = declarations();
  const all = new Map<string, string>();
  for (const [name, content] of Object.entries(types))
    all.set(`${ROOT}/${name}`, content);
  for (const [name, content] of Object.entries(files))
    all.set(`${ROOT}/pkg/${name}`, content);
  const directories = new Set<string>();
  for (const file of all.keys())
    for (let d = path.posix.dirname(file); d !== "/"; d = path.posix.dirname(d))
      directories.add(d);

  const options: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    lib: ["lib.es2022.d.ts", "lib.dom.d.ts"],
    types: [],
    strict: !js,
    allowJs: js,
    checkJs: js,
    noEmit: true,
    skipLibCheck: true,
  };
  const host: ts.CompilerHost = {
    getSourceFile: (fileName, version) => {
      const content = all.get(fileName);
      if (content === undefined) return undefined;
      // The user's files change between calls; declarations don't.
      const cached = fileName.startsWith(`${ROOT}/node_modules/`);
      const hit = cached ? parsed.get(fileName) : undefined;
      if (hit) return hit;
      const file = ts.createSourceFile(fileName, content, version);
      if (cached) parsed.set(fileName, file);
      return file;
    },
    getDefaultLibFileName: () => `${LIB}/lib.d.ts`,
    getDefaultLibLocation: () => LIB,
    writeFile: () => {},
    getCurrentDirectory: () => ROOT,
    getCanonicalFileName: (f) => f,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => "\n",
    fileExists: (f) => all.has(f),
    readFile: (f) => all.get(f),
    directoryExists: (d) => directories.has(d.replace(/\/$/, "")),
    getDirectories: () => [],
    realpath: (f) => f,
  };
  const program = ts.createProgram(
    roots.map((r) => `${ROOT}/pkg/${r}`),
    options,
    host,
  );
  return ts.getPreEmitDiagnostics(program);
}

/** For JavaScript only missing names and modules are errors worth reporting. */
const MISSING = new Set([2304, 2305, 2307, 2552, 2614, 2724]);

const describe = (diagnostics: readonly ts.Diagnostic[]) =>
  diagnostics
    .slice(0, 3)
    .map((d) => {
      const line = d.file
        ? `line ${d.file.getLineAndCharacterOfPosition(d.start ?? 0).line + 1}: `
        : "";
      return line + ts.flattenDiagnosticMessageText(d.messageText, " ");
    })
    .join("; ")
    .slice(0, 400);

const check = (id: Check["id"], label: string, problems: string): Check => ({
  id,
  label,
  status: problems ? "failed" : "passed",
  detail: problems,
});

/** Syntax, imports and dependencies, types, and whether the package builds. */
export function checkPackage(
  files: PackageFiles,
  component: string,
  peerDependencies: Record<string, string>,
): Check[] {
  const js = component.endsWith(".jsx");
  const code = files[component];
  const syntax = syntaxErrors(component, code);
  const undeclared = importsOf(code).filter(
    (i) => i.startsWith(".") || !Object.hasOwn(peerDependencies, packageOf(i)),
  );
  const results = [
    check("syntax", "Syntax", describe(syntax)),
    check(
      "imports",
      "Imports and dependencies",
      undeclared.length
        ? `Not in the package's dependencies: ${undeclared.join(", ")}`
        : "",
    ),
  ];
  const typesLabel = js ? "Missing imports and names" : "TypeScript";
  if (syntax.length)
    return [
      ...results,
      check("types", typesLabel, "Fix the syntax errors first."),
      check("build", "Package build", "Fix the syntax errors first."),
    ];
  const errors = (roots: string[]) => {
    const found = diagnose(files, roots, js);
    return js ? found.filter((d) => MISSING.has(d.code)) : found;
  };
  // The whole package, so the entry point, providers and example agree.
  const sources = Object.keys(files).filter((f) =>
    /^(src|examples)\/.*(?<!\.d)\.(ts|tsx|js|jsx)$/.test(f),
  );
  return [
    ...results,
    check("types", typesLabel, describe(errors([component]))),
    check("build", "Package build", describe(errors(sources))),
  ];
}
