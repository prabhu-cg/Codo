import type { DraftSpec, Style } from "../spec";
import type { CssAdapter } from "./types";

// Complete class names only: Tailwind finds them by scanning source text.
const ACCENT = {
  slate: {
    solid: "bg-slate-900 text-white hover:bg-slate-700",
    text: "text-slate-700 dark:text-slate-300",
    ring: "ring-2 ring-slate-900 dark:ring-slate-300",
    soft: "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100",
    focus: "focus-visible:outline-slate-500",
  },
  indigo: {
    solid: "bg-indigo-600 text-white hover:bg-indigo-700",
    text: "text-indigo-700 dark:text-indigo-300",
    ring: "ring-2 ring-indigo-600",
    soft: "bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200",
    focus: "focus-visible:outline-indigo-500",
  },
  emerald: {
    solid: "bg-emerald-700 text-white hover:bg-emerald-800",
    text: "text-emerald-700 dark:text-emerald-300",
    ring: "ring-2 ring-emerald-600",
    soft: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
    focus: "focus-visible:outline-emerald-500",
  },
  rose: {
    solid: "bg-rose-700 text-white hover:bg-rose-800",
    text: "text-rose-700 dark:text-rose-300",
    ring: "ring-2 ring-rose-600",
    soft: "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200",
    focus: "focus-visible:outline-rose-500",
  },
  amber: {
    solid: "bg-amber-400 text-slate-900 hover:bg-amber-500",
    text: "text-amber-800 dark:text-amber-300",
    ring: "ring-2 ring-amber-500",
    soft: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
    focus: "focus-visible:outline-amber-600",
  },
  sky: {
    solid: "bg-sky-700 text-white hover:bg-sky-800",
    text: "text-sky-700 dark:text-sky-300",
    ring: "ring-2 ring-sky-600",
    soft: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
    focus: "focus-visible:outline-sky-500",
  },
};
const RADIUS = {
  none: { box: "rounded-none", control: "rounded-none" },
  small: { box: "rounded-lg", control: "rounded-md" },
  large: { box: "rounded-2xl", control: "rounded-full" },
};

function classes(style: Style, tokens: DraftSpec["tokens"]): string {
  const accent = ACCENT[tokens.accent];
  const radius = RADIUS[tokens.radius];
  const button = `inline-flex items-center justify-center px-4 py-2 text-sm font-semibold gap-2 transition-colors active:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 ${radius.control} ${accent.focus}`;
  const map: Record<Style, string> = {
    stack: "flex flex-col",
    row: "flex flex-row",
    "row-wrap": "flex flex-row flex-wrap",
    "grid-2": "grid grid-cols-1 sm:grid-cols-2",
    "grid-3": "grid grid-cols-1 md:grid-cols-3",
    "grid-4": "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
    "items-center": "items-center",
    "justify-center": "justify-center",
    "justify-between": "justify-between",
    "gap-sm": "gap-2",
    "gap-md": "gap-4",
    "gap-lg": "gap-8",
    "pad-sm": "p-2",
    "pad-md": "p-4",
    "pad-lg": "p-4 sm:p-8",
    "full-width": "w-full",
    narrow: "w-full max-w-sm",
    wide: "w-full max-w-5xl",
    centered: "mx-auto",
    grow: "flex-1",
    surface: "bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100",
    "muted-surface":
      "bg-slate-50 text-slate-900 dark:bg-slate-800 dark:text-slate-100",
    bordered: "border border-slate-200 dark:border-slate-700",
    shadow: "shadow-md",
    rounded: radius.box,
    "tone-success":
      "border border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100",
    "tone-warning":
      "border border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100",
    "tone-danger":
      "border border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-100",
    highlight: accent.ring,
    selected: accent.soft,
    "divider-top": "border-t border-slate-200 pt-3 dark:border-slate-700",
    "text-center": "text-center",
    "text-small": "text-sm",
    "text-large": "text-lg",
    title: "text-xl font-semibold",
    display: "text-4xl font-bold tracking-tight",
    bold: "font-semibold",
    muted: "text-slate-600 dark:text-slate-400",
    "accent-text": accent.text,
    "list-plain": "list-none p-0",
    "button-primary": `${button} ${accent.solid}`,
    "button-secondary": `${button} border border-slate-300 hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800`,
    "button-ghost": `${button} hover:bg-slate-100 dark:hover:bg-slate-800`,
    segmented: `inline-flex gap-1 self-center border border-slate-200 p-1 dark:border-slate-700 ${radius.control}`,
    field: `w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 ${tokens.radius === "none" ? "rounded-none" : "rounded-md"} ${accent.focus}`,
    badge: `inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${accent.soft}`,
    avatar: "size-12 rounded-full object-cover",
    "visually-hidden": "sr-only",
    compact: "text-xs",
    spinner:
      "inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent",
    // Drawn by the framework adapter, not with classes.
    "icon-arrow": "",
    "icon-check": "",
    "icon-plus": "",
    "icon-close": "",
    "icon-star": "",
  };
  return map[style];
}

export const tailwind: CssAdapter = {
  id: "tailwind",
  label: "Tailwind CSS",
  classesFor: (styles, tokens, tag) => {
    // A tone replaces the surface colours, so the two cannot fight.
    const toned = styles.some((s) => s.startsWith("tone-"));
    const usable = styles.filter(
      (s) =>
        !(s === "field" && tag !== "input" && tag !== "textarea") &&
        !(s.startsWith("button-") && tag !== "button" && tag !== "a") &&
        !(toned && /^(surface|muted-surface|bordered)$/.test(s)),
    );
    let result = [
      ...new Set(usable.flatMap((s) => classes(s, tokens).split(" "))),
    ].filter(Boolean);
    // Centring alone would shrink a grid to its text, leaving narrow columns.
    if (result.includes("grid") && result.includes("mx-auto"))
      result.push("w-full", "max-w-5xl");
    // Compact replaces a button's or field's own size, so the two cannot fight.
    if (usable.includes("compact")) {
      const sized = result.some((c) => c === "px-4" || c === "px-3");
      result = result.filter((c) => !/^(px-4|py-2|text-sm)$/.test(c));
      if (sized) result.push("px-2.5", "py-1");
    }
    return result.join(" ");
  },
  dependencies: [{ name: "tailwindcss", version: "^4.0.0", kind: "build" }],
  setup:
    "Tailwind CSS v4 must be set up in your project, and this file must be inside the paths Tailwind scans.",
};
