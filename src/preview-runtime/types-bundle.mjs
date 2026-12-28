// Gathers the type declarations generated code can depend on into one file,
// so the server can type-check it without an installed node_modules.
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import ts from "typescript";

const ENTRY = path.resolve("src/preview-runtime/.types-entry.tsx");
const MUI = [
  "Avatar",
  "Box",
  "Button",
  "Checkbox",
  "Chip",
  "CircularProgress",
  "Divider",
  "GlobalStyles",
  "Link",
  "OutlinedInput",
  "Paper",
  "Typography",
  "styles",
];
const modules = [
  "react",
  "react/jsx-runtime",
  "@chakra-ui/react",
  ...MUI.map((name) => `@mui/material/${name}`),
];
writeFileSync(
  ENTRY,
  modules.map((m, i) => `import * as m${i} from "${m}";`).join("\n") +
    "\nexport const el = <div />;\n",
);
const program = ts.createProgram([ENTRY], {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  lib: ["lib.es2022.d.ts", "lib.dom.d.ts"],
  types: [],
  strict: true,
  noEmit: true,
});
const errors = ts
  .getPreEmitDiagnostics(program)
  .filter((d) => d.file?.fileName === ENTRY);
rmSync(ENTRY);
if (errors.length) throw new Error("Type bundle: a module failed to resolve.");

// pnpm's real paths are flattened to node_modules/<package>/...
const flat = (file) => {
  const at = file.lastIndexOf("/node_modules/");
  return at < 0 ? null : file.slice(at + 1);
};
const bundle = {};
for (const source of program.getSourceFiles()) {
  const name = flat(source.fileName);
  if (!name) continue;
  bundle[name] = source.text;
  // Resolution needs each package.json up to the package root.
  for (let dir = path.dirname(source.fileName); ; dir = path.dirname(dir)) {
    const json = path.join(dir, "package.json");
    const key = flat(json);
    if (!key || /node_modules\/(@[^/]+)?\/?package\.json$/.test(key)) break;
    if (existsSync(json)) bundle[key] = readFileSync(json, "utf8");
    if (path.basename(path.dirname(dir)) === "node_modules") break;
    if (/node_modules\/@[^/]+\/[^/]+$/.test(dir)) break;
  }
}
mkdirSync("src/generated", { recursive: true });
writeFileSync("src/generated/type-bundle.json", JSON.stringify(bundle));
