import type { Style } from "../spec";

/*
 * Styling ownership. When a CSS framework and a component library are both
 * present, the framework owns these (arrangement and space) and the library
 * owns everything else. With no framework, the library owns both.
 */
const LAYOUT = new Set<Style>([
  "stack",
  "row",
  "row-wrap",
  "grid-2",
  "grid-3",
  "grid-4",
  "items-center",
  "items-start",
  "justify-center",
  "justify-between",
  "gap-sm",
  "gap-md",
  "gap-lg",
  "pad-sm",
  "pad-md",
  "pad-lg",
  "full-width",
  "narrow",
  "wide",
  "centered",
  "grow",
  "text-center",
]);

export const isLayout = (style: Style) => LAYOUT.has(style);
