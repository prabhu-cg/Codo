import { noLibrary } from "./no-library";
import { react } from "./react";
import { tailwind } from "./tailwind";
import type { Selection } from "./types";

/**
 * The authority on which stacks can be generated. Only tested adapters are
 * listed; AI has no say. The full compatibility registry (versions, peers, CSS
 * conflicts) arrives with the Bootstrap, Material UI and Chakra adapters.
 */
export const FRAMEWORKS = { react };
export const CSS_FRAMEWORKS = { tailwind };
export const LIBRARIES = { none: noLibrary };

export function resolveStack(selection: Selection) {
  const own = <T>(map: Record<string, T>, key: string): T | undefined =>
    Object.hasOwn(map, key) ? map[key] : undefined;
  const framework = own(FRAMEWORKS, selection.framework);
  const css = own(CSS_FRAMEWORKS, selection.css);
  const library = own(LIBRARIES, selection.library);
  if (
    !framework ||
    !css ||
    !library ||
    !framework.languages.includes(selection.language)
  )
    return null;
  return { framework, css, library };
}
