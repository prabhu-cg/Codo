// Builds one preview frame per supported stack and copies the code editor's
// files, so both are served by Codo itself and nothing is loaded from a CDN.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { build } from "esbuild";

const entries = readdirSync("src/preview-runtime/entries");
rmSync("public/preview", { recursive: true, force: true });
mkdirSync("public/preview", { recursive: true });

await build({
  entryPoints: entries.map((e) => `src/preview-runtime/entries/${e}`),
  outdir: "public/preview",
  bundle: true,
  minify: true,
  format: "iife",
  jsx: "automatic",
  tsconfig: "tsconfig.json",
  loader: { ".css": "text" },
  define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "warning",
});

const PAGE = `
      html { background: #fff; color: #0f172a; font-family: system-ui, sans-serif; }
      html.dark { background: #020617; color: #f1f5f9; color-scheme: dark; }
      body { margin: 0; padding: 1.5rem; }
      #root { display: flow-root; }`;

const frame = (stack) => {
  const tailwind = stack.startsWith("tailwind-");
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>Component preview</title>
${
  stack === "tailwind-mui"
    ? "    <style>@layer theme, base, mui, components, utilities;</style>\n"
    : ""
}    <style${tailwind ? ' type="text/tailwindcss"' : ""}>${
    tailwind ? "\n      @custom-variant dark (&:where(.dark, .dark *));" : ""
  }${PAGE}
    </style>
  </head>
  <body>
    <main id="root"></main>
    <script src="/preview/${stack}.js"></script>
  </body>
</html>
`;
};

for (const entry of entries) {
  const stack = path.parse(entry).name;
  writeFileSync(`public/preview/${stack}.html`, frame(stack));
}
cpSync("node_modules/axe-core/axe.min.js", "public/preview/axe.js");

rmSync("public/monaco", { recursive: true, force: true });
cpSync("node_modules/monaco-editor/min/vs", "public/monaco/vs", {
  recursive: true,
});
