import {
  CATEGORIES,
  evaluate,
  type Packages,
  type Selection,
} from "@/features/compatibility/registry";
import { bootstrap } from "./bootstrap";
import { chakra } from "./chakra";
import { javascript, typescript } from "./language";
import { mui } from "./mui";
import { noCss } from "./no-css";
import { react } from "./react";
import { tailwind } from "./tailwind";
import type { LibraryAdapter } from "./types";

/*
 * Which code implements each choice. What may be combined is decided by the
 * compatibility registry, not here.
 */
const FRAMEWORKS = { react };
const CSS_FRAMEWORKS = { tailwind, bootstrap, none: noCss };
const LIBRARIES: Record<string, LibraryAdapter | null> = {
  none: null,
  mui,
  chakra,
};
const LANGUAGES = { ts: typescript, js: javascript };

/** Null unless the registry allows the combination. */
export function resolveStack(selection: Selection) {
  const verdict = evaluate(selection);
  if (verdict.status === "incompatible") return null;
  const peerDependencies: Packages = {
    react: CATEGORIES.framework.options[0].version,
    ...verdict.peerDependencies,
  };
  return {
    framework: FRAMEWORKS[selection.framework as keyof typeof FRAMEWORKS],
    css: CSS_FRAMEWORKS[selection.css as keyof typeof CSS_FRAMEWORKS],
    library: LIBRARIES[selection.library],
    language: LANGUAGES[selection.language],
    verdict,
    peerDependencies,
  };
}
export type Stack = NonNullable<ReturnType<typeof resolveStack>>;
