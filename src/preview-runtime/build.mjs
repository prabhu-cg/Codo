// Builds the preview frame's script and copies the code editor's files, so
// both are served by Codo itself and nothing is loaded from a CDN.
import { cpSync, rmSync } from "node:fs";
import { build } from "esbuild";

await build({
  entryPoints: ["src/preview-runtime/main.tsx"],
  outfile: "public/preview/runtime.js",
  bundle: true,
  minify: true,
  format: "iife",
  jsx: "automatic",
  tsconfig: "tsconfig.json",
  define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "warning",
});

rmSync("public/monaco", { recursive: true, force: true });
cpSync("node_modules/monaco-editor/min/vs", "public/monaco/vs", {
  recursive: true,
});
