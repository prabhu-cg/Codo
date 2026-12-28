import "server-only";
import { format } from "prettier";
import ts from "typescript";
import type { Selection } from "@/features/compatibility/registry";
import { readme } from "@/features/export/docs";
import type { Stack } from "./adapters/registry";
import type { GeneratedFile } from "./adapters/types";
import { GenerationError } from "./errors";
import type { ComponentSpec } from "./spec";

/** "@mui/material/Button" -> "@mui/material". */
export const packageOf = (specifier: string) =>
  specifier
    .split("/")
    .slice(0, specifier.startsWith("@") ? 2 : 1)
    .join("/");

export const importsOf = (code: string) =>
  ts.preProcessFile(code, true, true).importedFiles.map((f) => f.fileName);

export const syntaxErrors = (path: string, code: string) =>
  ts.transpileModule(code, {
    compilerOptions: {
      jsx: ts.JsxEmit.Preserve,
      target: ts.ScriptTarget.ESNext,
      module: ts.ModuleKind.ESNext,
      allowJs: true,
    },
    fileName: path,
    reportDiagnostics: true,
  }).diagnostics ?? [];

/**
 * Build validation at request time: the file parses and imports only what the
 * stack declares. Type-checking of adapter output happens in the test suite.
 */
export function validateBuild(
  path: string,
  code: string,
  allowed: string[] = ["react"],
): void {
  if (
    syntaxErrors(path, code).length ||
    importsOf(code).some((i) => !allowed.includes(packageOf(i)))
  ) {
    throw new GenerationError("build_failed");
  }
}

/** Formats one source file in the chosen language. */
export async function formatSource(
  source: string,
  language: Stack["language"],
): Promise<string> {
  return format(language.transform(source), {
    parser: language.id === "js" ? "babel" : "typescript",
  });
}

export async function packageFiles(
  spec: ComponentSpec,
  source: GeneratedFile[],
  selection: Selection,
  stack: Stack,
): Promise<GeneratedFile[]> {
  const files: GeneratedFile[] = [];
  for (const file of source) {
    const path = file.path.replace(/\.tsx$/, `.${stack.language.extension}`);
    const content = await formatSource(file.content, stack.language).catch(
      () => {
        throw new GenerationError("build_failed");
      },
    );
    validateBuild(path, content, Object.keys(stack.peerDependencies));
    files.push({ path, content });
  }
  files.push({
    path: "README.md",
    content: readme(spec, selection, stack.verdict, stack.peerDependencies),
  });
  return files;
}
