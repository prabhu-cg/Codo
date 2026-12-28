import type { SpecElement, Style } from "../spec";
import type { LibraryAdapter, Look, Props, Tokens, View } from "./types";

const PALETTE: Record<Tokens["accent"], string> = {
  slate: "gray",
  indigo: "purple",
  emerald: "green",
  rose: "red",
  amber: "orange",
  sky: "cyan",
};
const RADIUS = { none: "none", small: "md", large: "full" };
const BOX_RADIUS = { none: "none", small: "md", large: "2xl" };

const columns = (breakpoint: string, count: number): Props => ({
  display: "grid",
  gridTemplateColumns: {
    base: "minmax(0, 1fr)",
    [breakpoint]: `repeat(${count}, minmax(0, 1fr))`,
  },
});
const tone = (color: string): Props => ({
  borderWidth: "2px",
  borderColor: `${color}.solid`,
});

function styleProps(styles: Style[], tokens: Tokens): Props {
  const palette = PALETTE[tokens.accent];
  const map: Partial<Record<Style, Props>> = {
    stack: { display: "flex", flexDirection: "column" },
    row: { display: "flex", flexDirection: "row" },
    "row-wrap": { display: "flex", flexDirection: "row", flexWrap: "wrap" },
    "grid-2": columns("sm", 2),
    "grid-3": columns("md", 3),
    "grid-4": columns("sm", 4),
    "items-center": { alignItems: "center" },
    "items-start": { alignItems: "flex-start" },
    "justify-center": { justifyContent: "center" },
    "justify-between": { justifyContent: "space-between" },
    "gap-sm": { gap: "2" },
    "gap-md": { gap: "4" },
    "gap-lg": { gap: "8" },
    "pad-sm": { p: "2" },
    "pad-md": { p: "4" },
    "pad-lg": { p: { base: "4", sm: "8" } },
    "full-width": { w: "full" },
    narrow: { w: "full", maxW: "sm" },
    wide: { w: "full", maxW: "5xl" },
    centered: { mx: "auto" },
    grow: { flex: "1" },
    surface: { bg: "bg.panel", color: "fg" },
    "muted-surface": { bg: "bg.muted", color: "fg" },
    bordered: { borderWidth: "1px" },
    shadow: { shadow: "md" },
    rounded: { rounded: BOX_RADIUS[tokens.radius] },
    "tone-success": tone("green"),
    "tone-warning": tone("yellow"),
    "tone-danger": tone("red"),
    highlight: { borderWidth: "2px", borderColor: `${palette}.solid` },
    selected: { bg: "bg.emphasized" },
    "divider-top": { borderTopWidth: "1px", pt: "3" },
    "text-center": { textAlign: "center" },
    badge: { alignSelf: "flex-start" },
    "text-small": { textStyle: "sm" },
    "text-large": { textStyle: "lg" },
    title: { textStyle: "xl", fontWeight: "semibold" },
    display: { textStyle: "4xl", fontWeight: "bold" },
    bold: { fontWeight: "semibold" },
    muted: { color: "fg.muted" },
    "accent-text": { color: `${palette}.fg` },
    "list-plain": { listStyleType: "none", m: "0", p: "0" },
    segmented: {
      display: "inline-flex",
      gap: "1",
      alignSelf: "center",
      borderWidth: "1px",
      rounded: BOX_RADIUS[tokens.radius],
      p: "1",
    },
    avatar: { boxSize: "12", rounded: "full", objectFit: "cover" },
    "visually-hidden": { srOnly: true },
  };
  const merged: Props = Object.assign({}, ...styles.map((s) => map[s] ?? {}));
  if (merged.display === "grid" && merged.mx) merged.w = "full";
  return merged;
}

const named = (name: string) => ({ from: "@chakra-ui/react", name });

function view(el: SpecElement, tokens: Tokens): View {
  const has = (style: Style) => el.style.includes(style);
  const attribute = (name: string) =>
    el.attributes.find((a) => a.name === name)?.value;
  const plain = (
    component: string,
    name = component,
    props: Props = {},
  ): View => ({
    component,
    import: named(name),
    look: (styles) => ({ props: { ...props, ...styleProps(styles, tokens) } }),
  });

  if (has("spinner")) return plain("Spinner", "Spinner", { size: "sm" });
  if (el.tag === "button")
    return {
      component: "Button",
      import: named("Button"),
      look: (styles): Look => ({
        props: {
          variant: styles.includes("button-primary")
            ? "solid"
            : styles.includes("button-secondary")
              ? "outline"
              : "ghost",
          colorPalette: PALETTE[tokens.accent],
          rounded: RADIUS[tokens.radius],
          size: styles.includes("compact") ? "xs" : "md",
          ...styleProps(styles, tokens),
        },
      }),
    };
  if (el.tag === "a")
    return plain("Link", "Link", { colorPalette: PALETTE[tokens.accent] });
  if (el.tag === "input" && attribute("type") === "checkbox")
    return {
      component: "Checkbox.Root",
      import: named("Checkbox"),
      look: () => ({ props: {} }),
      compound: ({ key, className, attributes, checked, setter }) => {
        const inner = attributes
          .map(([name, value]) => `${name}={${value}}`)
          .join(" ");
        const root = [
          key,
          className,
          checked && `checked={${checked}}`,
          setter &&
            `onCheckedChange={(details) => ${setter}(details.checked === true)}`,
        ]
          .filter(Boolean)
          .join(" ");
        return `<Checkbox.Root ${root}>\n<Checkbox.HiddenInput ${inner} />\n<Checkbox.Control />\n</Checkbox.Root>`;
      },
    };
  if (el.tag === "input") return plain("Input");
  if (el.tag === "textarea") return plain("Textarea");
  if (has("badge")) return plain("Badge");
  if (el.tag === "hr") return plain("Separator");
  if (el.tag === "h2" || el.tag === "h3" || el.tag === "h4")
    return plain("Heading", "Heading", {
      as: el.tag,
      size: el.tag === "h2" ? "lg" : "md",
    });
  return plain(`chakra.${el.tag}`, "chakra");
}

export const chakra: LibraryAdapter = {
  id: "chakra",
  view: (el, { spec }) => view(el, spec.tokens),
  providers: () => `"use client";

import { ChakraProvider, defaultSystem } from "@chakra-ui/react";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return <ChakraProvider value={defaultSystem}>{children}</ChakraProvider>;
}
`,
};
