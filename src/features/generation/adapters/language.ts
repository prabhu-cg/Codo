import ts from "typescript";
import type { LanguageAdapter } from "./types";

export const typescript: LanguageAdapter = {
  id: "ts",
  extension: "tsx",
  transform: (source) => source,
};

/** Removes types and keeps JSX, so JavaScript has one source of truth. */
export const javascript: LanguageAdapter = {
  id: "js",
  extension: "jsx",
  transform: (source) =>
    ts.transpileModule(source, {
      compilerOptions: {
        target: ts.ScriptTarget.ESNext,
        module: ts.ModuleKind.ESNext,
        jsx: ts.JsxEmit.Preserve,
      },
      fileName: "component.tsx",
    }).outputText,
};
