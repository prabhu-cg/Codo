import type { ComponentSpec, Dependency, Style, DraftSpec } from "../spec";

export type Language = "ts" | "js";
export type GeneratedFile = { path: string; content: string };

export type Selection = {
  framework: string;
  language: Language;
  css: string;
  library: string;
};

export interface CssAdapter {
  id: string;
  label: string;
  classesFor(styles: Style[], tokens: DraftSpec["tokens"], tag: string): string;
  dependencies: Dependency[];
  setup: string;
}

export interface LibraryAdapter {
  id: string;
  label: string;
  dependencies: Dependency[];
  setup: string;
}

export interface FrameworkAdapter {
  id: string;
  label: string;
  languages: Language[];
  dependencies: Dependency[];
  generate(
    spec: ComponentSpec,
    options: { language: Language; css: CssAdapter },
  ): GeneratedFile[];
}
