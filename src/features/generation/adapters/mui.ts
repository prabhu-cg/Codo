import type { SpecElement, Style } from "../spec";
import type { LibraryAdapter, Look, Props, Tokens, View } from "./types";

const ACCENT: Record<Tokens["accent"], string> = {
  slate: "#0f172a",
  indigo: "#4f46e5",
  emerald: "#047857",
  rose: "#be123c",
  amber: "#fbbf24",
  sky: "#0369a1",
};
const RADIUS = { none: 0, small: 8, large: 16 };

/** Material UI's theme owns the tokens; the preview uses the same options. */
export const themeOptions = (tokens: Tokens) => ({
  palette: { primary: { main: ACCENT[tokens.accent] } },
  shape: { borderRadius: RADIUS[tokens.radius] },
});

const columns = (xs: number, breakpoint: string, count: number): Props => ({
  display: "grid",
  gridTemplateColumns: {
    xs: `repeat(${xs}, minmax(0, 1fr))`,
    [breakpoint]: `repeat(${count}, minmax(0, 1fr))`,
  },
});
const tone = (color: string): Props => ({
  border: 2,
  borderColor: `${color}.main`,
});

const SX: Partial<Record<Style, Props>> = {
  stack: { display: "flex", flexDirection: "column" },
  row: { display: "flex", flexDirection: "row" },
  "row-wrap": { display: "flex", flexDirection: "row", flexWrap: "wrap" },
  "grid-2": columns(1, "sm", 2),
  "grid-3": columns(1, "md", 3),
  "grid-4": columns(1, "sm", 4),
  "items-center": { alignItems: "center" },
  "items-start": { alignItems: "flex-start" },
  "justify-center": { justifyContent: "center" },
  "justify-between": { justifyContent: "space-between" },
  "gap-sm": { gap: 1 },
  "gap-md": { gap: 2 },
  "gap-lg": { gap: 4 },
  "pad-sm": { p: 1 },
  "pad-md": { p: 2 },
  "pad-lg": { p: { xs: 2, sm: 4 } },
  "full-width": { width: "100%" },
  narrow: { width: "100%", maxWidth: 384 },
  wide: { width: "100%", maxWidth: 1024 },
  centered: { mx: "auto" },
  grow: { flex: 1 },
  surface: { bgcolor: "background.paper", color: "text.primary" },
  "muted-surface": { bgcolor: "action.hover" },
  bordered: { border: 1, borderColor: "divider" },
  shadow: { boxShadow: 2 },
  rounded: { borderRadius: 1 },
  "tone-success": tone("success"),
  "tone-warning": tone("warning"),
  "tone-danger": tone("error"),
  highlight: { border: 2, borderColor: "primary.main" },
  selected: { bgcolor: "action.selected" },
  "divider-top": { borderTop: 1, borderColor: "divider", pt: 1.5 },
  "text-center": { textAlign: "center" },
  badge: { alignSelf: "flex-start" },
  "text-small": { fontSize: "0.875rem" },
  "text-large": { fontSize: "1.125rem" },
  title: { fontSize: "1.25rem", fontWeight: 600 },
  display: { fontSize: "2.25rem", fontWeight: 700 },
  bold: { fontWeight: 600 },
  muted: { color: "text.secondary" },
  "accent-text": { color: "primary.main" },
  "list-plain": { listStyle: "none", m: 0, p: 0 },
  segmented: {
    display: "inline-flex",
    gap: 0.5,
    alignSelf: "center",
    border: 1,
    borderColor: "divider",
    borderRadius: 1,
    p: 0.5,
  },
  "visually-hidden": {
    position: "absolute",
    width: "1px",
    height: "1px",
    overflow: "hidden",
    clip: "rect(0 0 0 0)",
  },
};

const sx = (styles: Style[]): Props => {
  const merged: Props = Object.assign({}, ...styles.map((s) => SX[s] ?? {}));
  if (merged.display === "grid" && merged.mx) merged.width = "100%";
  return merged;
};

const from = (name: string) => ({
  from: `@mui/material/${name}`,
  name,
  default: true,
});

const HEADINGS: Partial<Record<SpecElement["tag"], string>> = {
  h2: "h6",
  h3: "subtitle1",
  h4: "subtitle2",
  p: "body1",
};

const plain = (name: string, props: Props = {}): View => ({
  component: name,
  import: from(name),
  look: (styles) => ({ props, sx: sx(styles) }),
});

function view(el: SpecElement, hasChildren: boolean): View {
  const has = (style: Style) => el.style.includes(style);
  const attribute = (name: string) =>
    el.attributes.find((a) => a.name === name)?.value;
  const button = el.style.some((s) => s.startsWith("button-"));

  if (has("spinner"))
    return plain("CircularProgress", { size: 16, color: "inherit" });
  if (el.tag === "button" || (el.tag === "a" && button))
    return {
      component: "Button",
      import: from("Button"),
      look: (styles): Look => {
        const primary = styles.includes("button-primary");
        return {
          props: {
            variant: primary
              ? "contained"
              : styles.includes("button-secondary")
                ? "outlined"
                : "text",
            color: primary ? "primary" : "inherit",
            ...(styles.includes("compact") && { size: "small" }),
          },
          sx: { ...sx(styles), gap: 1 },
        };
      },
    };
  if (el.tag === "a") return plain("Link");
  if (el.tag === "input" && attribute("type") === "checkbox")
    return {
      ...plain("Checkbox"),
      omit: ["type"],
      inner: { prop: "slotProps", key: "input", names: ["aria-label"] },
    };
  if (el.tag === "input" || el.tag === "textarea")
    return {
      ...plain("OutlinedInput", {
        size: "small",
        fullWidth: true,
        ...(el.tag === "textarea" && { multiline: true, minRows: 3 }),
      }),
      inner: { prop: "slotProps", key: "input", names: ["aria-label"] },
    };
  if (has("badge") && el.text !== null && !hasChildren)
    return { ...plain("Chip", { size: "small" }), textProp: "label" };
  if (el.tag === "img" && has("avatar")) return plain("Avatar");
  if (el.tag === "hr") return plain("Divider");
  const variant = HEADINGS[el.tag];
  if (variant) return plain("Typography", { component: el.tag, variant });
  if (has("surface") || has("bordered"))
    return plain("Paper", { component: el.tag, variant: "outlined" });
  return plain("Box", { component: el.tag });
}

export const mui: LibraryAdapter = {
  id: "mui",
  view: (el, { spec }) =>
    view(
      el,
      spec.elements.some((c) => c.parent === el.id),
    ),
  providers: (tokens, cssId) => {
    const theme = `const theme = createTheme(${JSON.stringify(themeOptions(tokens), null, 2)});`;
    const layered = cssId === "tailwind";
    return `"use client";

import { createTheme, ThemeProvider${layered ? ", StyledEngineProvider" : ""} } from "@mui/material/styles";
${layered ? 'import GlobalStyles from "@mui/material/GlobalStyles";\n' : ""}import type { ReactNode } from "react";

${theme}

export function Providers({ children }: { children: ReactNode }) {
  return (
${
  layered
    ? `    // Material UI sits in its own CSS layer, so Tailwind utilities can win.
    <StyledEngineProvider enableCssLayer>
      <GlobalStyles styles="@layer theme, base, mui, components, utilities;" />
      <ThemeProvider theme={theme}>{children}</ThemeProvider>
    </StyledEngineProvider>`
    : "    <ThemeProvider theme={theme}>{children}</ThemeProvider>"
}
  );
}
`;
  },
};
