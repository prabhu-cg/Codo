import type { Selection } from "@/features/compatibility/registry";
import type { ComponentSpec, DraftSpec, SpecElement, Style } from "../spec";

export type { Selection };
export type Language = Selection["language"];
export type GeneratedFile = { path: string; content: string };
export type Tokens = DraftSpec["tokens"];

export interface CssAdapter {
  id: string;
  classesFor(styles: Style[], tokens: Tokens, tag: string): string;
  /** Extra stylesheet the component needs, or "". */
  stylesheet(tokens: Tokens): string;
}

/** A JSON-serialisable set of JSX props. */
export type Props = Record<string, unknown>;

export type Look = {
  /** Style props spread onto the element. */
  props: Props;
  /** Merged as an array, for libraries with a style object prop. */
  sx?: Props;
};

export type View = {
  /** The JSX element to write, e.g. "Button" or "chakra.section". */
  component: string;
  import: { from: string; name: string; default?: boolean };
  /** Look of the element for a set of styles; the component stays the same. */
  look(styles: Style[]): Look;
  /** Attributes the component passes to an inner input. */
  inner?: { prop: string; key: string; names: string[] };
  /** Attributes the component sets itself. */
  omit?: string[];
  /** Pass the text as this prop instead of as children. */
  textProp?: string;
  /** Whole markup for parts made of several components. */
  compound?(parts: {
    key: string | null;
    className: string | null;
    attributes: [string, string][];
    checked: string | null;
    setter: string | null;
  }): string;
};

export interface LibraryAdapter {
  id: string;
  view(el: SpecElement, context: { spec: ComponentSpec }): View;
  /** A provider component for the user's app, as TSX. */
  providers(tokens: Tokens, cssId: string): string;
}

export interface FrameworkAdapter {
  id: string;
  generate(
    spec: ComponentSpec,
    options: { css: CssAdapter; library: LibraryAdapter | null },
  ): GeneratedFile[];
}

export interface LanguageAdapter {
  id: Language;
  extension: "tsx" | "jsx";
  /** The framework emits TypeScript; each language turns it into its own. */
  transform(source: string): string;
}
