import type { Style } from "../spec";
import type { CssAdapter, Tokens } from "./types";

const ACCENT: Record<Tokens["accent"], [string, string]> = {
  slate: ["#0f172a", "#ffffff"],
  indigo: ["#4f46e5", "#ffffff"],
  emerald: ["#047857", "#ffffff"],
  rose: ["#be123c", "#ffffff"],
  amber: ["#fbbf24", "#0f172a"],
  sky: ["#0369a1", "#ffffff"],
};
const RADIUS = { none: "rounded-0", small: "rounded-3", large: "rounded-4" };

function classes(style: Style, tokens: Tokens, tag: string): string {
  const button =
    "btn d-inline-flex align-items-center justify-content-center gap-2";
  const pill =
    tokens.radius === "large"
      ? " rounded-pill"
      : tokens.radius === "none"
        ? " rounded-0"
        : "";
  const tone = (name: string) =>
    `border border-${name}-subtle bg-${name}-subtle text-${name}-emphasis`;
  const map: Record<Style, string> = {
    stack: "d-flex flex-column",
    row: "d-flex flex-row",
    "row-wrap": "d-flex flex-row flex-wrap",
    "grid-2": "cx-grid cx-grid-2",
    "grid-3": "cx-grid cx-grid-3",
    "grid-4": "cx-grid cx-grid-4",
    "items-center": "align-items-center",
    "justify-center": "justify-content-center",
    "justify-between": "justify-content-between",
    "gap-sm": "gap-2",
    "gap-md": "gap-3",
    "gap-lg": "gap-5",
    "pad-sm": "p-2",
    "pad-md": "p-3",
    "pad-lg": "p-3 p-sm-5",
    "full-width": "w-100",
    narrow: "w-100 cx-narrow",
    wide: "w-100 cx-wide",
    centered: "mx-auto",
    grow: "flex-fill",
    surface: "bg-body text-body",
    "muted-surface": "bg-body-tertiary text-body",
    bordered: "border",
    shadow: "shadow",
    rounded: RADIUS[tokens.radius],
    "tone-success": tone("success"),
    "tone-warning": tone("warning"),
    "tone-danger": tone("danger"),
    highlight: "cx-highlight",
    selected: "cx-selected",
    "divider-top": "border-top pt-3",
    "text-center": "text-center",
    "text-small": "small",
    "text-large": "fs-5",
    title: "fs-5 fw-semibold",
    display: "display-6 fw-bold",
    bold: "fw-semibold",
    muted: "text-body-secondary",
    "accent-text": "cx-accent-text",
    "list-plain": "list-unstyled m-0",
    "button-primary": `${button} cx-btn-primary${pill}`,
    "button-secondary": `${button} btn-outline-secondary${pill}`,
    "button-ghost": `${button} btn-link text-decoration-none text-body${pill}`,
    segmented: `d-inline-flex gap-1 align-self-center border p-1${pill || " rounded-3"}`,
    field: tokens.radius === "none" ? "form-control rounded-0" : "form-control",
    badge: "badge cx-badge align-self-start",
    avatar: "rounded-circle object-fit-cover cx-avatar",
    "visually-hidden": "visually-hidden",
    compact:
      tag === "input" || tag === "textarea" ? "form-control-sm" : "btn-sm",
    spinner: "spinner-border spinner-border-sm",
    // Drawn by the framework adapter, not with classes.
    "icon-arrow": "",
    "icon-check": "",
    "icon-plus": "",
    "icon-close": "",
    "icon-star": "",
    "items-start": "align-items-start",
    "fill-accent": "",
    "fill-image": "",
  };
  return map[style];
}

export const bootstrap: CssAdapter = {
  id: "bootstrap",
  classesFor: (styles, tokens, tag) => {
    const toned = styles.some((s) => s.startsWith("tone-"));
    const usable = styles.filter(
      (s) =>
        !(s === "field" && tag !== "input" && tag !== "textarea") &&
        !(s.startsWith("button-") && tag !== "button" && tag !== "a") &&
        !(toned && /^(surface|muted-surface|bordered)$/.test(s)),
    );
    const result = [
      ...new Set(usable.flatMap((s) => classes(s, tokens, tag).split(" "))),
    ].filter(Boolean);
    if (result.includes("cx-grid") && result.includes("mx-auto"))
      result.push("w-100", "cx-wide");
    return result.join(" ");
  },
  stylesheet: ({ accent }) => {
    const [solid, ink] = ACCENT[accent];
    return `.cx-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
@media (min-width: 576px) {
  .cx-grid-2, .cx-grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (min-width: 768px) {
  .cx-grid-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (min-width: 992px) {
  .cx-grid-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
.cx-narrow { max-width: 24rem; }
.cx-wide { max-width: 64rem; }
.cx-btn-primary {
  --bs-btn-color: ${ink};
  --bs-btn-bg: ${solid};
  --bs-btn-border-color: ${solid};
  --bs-btn-hover-color: ${ink};
  --bs-btn-hover-bg: color-mix(in srgb, ${solid} 85%, black);
  --bs-btn-hover-border-color: color-mix(in srgb, ${solid} 85%, black);
  --bs-btn-active-color: ${ink};
  --bs-btn-active-bg: color-mix(in srgb, ${solid} 75%, black);
  --bs-btn-disabled-color: ${ink};
  --bs-btn-disabled-bg: ${solid};
  --bs-btn-disabled-border-color: ${solid};
}
.cx-highlight { outline: 2px solid ${solid}; outline-offset: -1px; }
.cx-selected, .cx-badge { background-color: color-mix(in srgb, ${solid} 16%, transparent); color: inherit; }
.cx-accent-text { color: color-mix(in srgb, ${solid} 70%, var(--bs-body-color)); }
.cx-avatar { width: 3rem; height: 3rem; }
`;
  },
};
