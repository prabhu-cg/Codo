import "server-only";
import { format } from "prettier";
import ts from "typescript";
import type {
  CssAdapter,
  GeneratedFile,
  Language,
  LibraryAdapter,
} from "./adapters/types";
import { GenerationError } from "./errors";
import type { ComponentSpec } from "./spec";

const ALLOWED_IMPORTS = new Set(["react"]);

/** Removes types and keeps JSX, so JavaScript output has one source of truth. */
function toJavaScript(code: string): string {
  return ts.transpileModule(code, {
    compilerOptions: {
      target: ts.ScriptTarget.ESNext,
      module: ts.ModuleKind.ESNext,
      jsx: ts.JsxEmit.Preserve,
    },
    fileName: "component.tsx",
  }).outputText;
}

/**
 * Build validation at request time: the file parses and imports only what we
 * declare. Full type-checking of adapter output happens in the test suite.
 */
export function validateBuild(path: string, code: string): void {
  const { diagnostics = [] } = ts.transpileModule(code, {
    compilerOptions: {
      jsx: ts.JsxEmit.Preserve,
      target: ts.ScriptTarget.ESNext,
      module: ts.ModuleKind.ESNext,
      allowJs: true,
    },
    fileName: path,
    reportDiagnostics: true,
  });
  const imports = ts
    .preProcessFile(code, true, true)
    .importedFiles.map((f) => f.fileName);
  if (diagnostics.length || imports.some((i) => !ALLOWED_IMPORTS.has(i))) {
    throw new GenerationError("build_failed");
  }
}

const list = (items: string[]) =>
  items.length ? items.map((i) => `- ${i}`).join("\n") : "- None";

function readme(
  spec: ComponentSpec,
  file: string,
  css: CssAdapter,
  library: LibraryAdapter,
): string {
  const props = [
    ...spec.props.map((p) => `\`${p.name}\` (${p.type}): ${p.description}`),
    ...spec.variants.map(
      (v) => `\`${v.name}\`: ${v.options.join(", ")} (default ${v.default})`,
    ),
  ];
  return `# ${spec.name}

${spec.description}

## Usage

\`\`\`jsx
import { ${spec.name} } from "./${spec.name}";

<${spec.name} />
\`\`\`

## Dependencies

${list(spec.dependencies.map((d) => `${d.name} ${d.version} (${d.kind})`))}

${[css.setup, library.setup].filter(Boolean).join("\n")}

## Props and variants

${list(props)}

## Behaviour

${list([...spec.interactions, ...spec.responsive])}

## Accessibility and keyboard

${list([...spec.accessibility, ...spec.keyboard])}
`;
}

export async function packageFiles(
  spec: ComponentSpec,
  source: GeneratedFile[],
  {
    language,
    css,
    library,
  }: { language: Language; css: CssAdapter; library: LibraryAdapter },
): Promise<GeneratedFile[]> {
  const files: GeneratedFile[] = [];
  for (const file of source) {
    const path =
      language === "js" ? file.path.replace(/\.tsx$/, ".jsx") : file.path;
    let content: string;
    try {
      content = await format(
        language === "js" ? toJavaScript(file.content) : file.content,
        {
          parser: language === "js" ? "babel" : "typescript",
        },
      );
    } catch {
      throw new GenerationError("build_failed");
    }
    validateBuild(path, content);
    files.push({ path, content });
  }
  files.push({
    path: "README.md",
    content: readme(spec, files[0].path, css, library),
  });
  return files;
}
