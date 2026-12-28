import type { CssAdapter } from "./types";

/** The component library does all the styling. */
export const noCss: CssAdapter = {
  id: "none",
  classesFor: () => "",
  stylesheet: () => "",
};
