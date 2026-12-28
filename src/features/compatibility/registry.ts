/*
 * The authority on which stacks can be generated: data and pure functions,
 * shared by the configuration screen and the server. AI has no say.
 * A combination is listed as supported only once tests type-check, render and
 * bundle its output.
 */
export const REGISTRY_VERSION = "1";

export type Selection = {
  framework: string;
  language: "ts" | "js";
  css: string;
  library: string;
};
export type Category = keyof Selection;
export type Status = "compatible" | "configuration" | "incompatible";
export type Maturity = "verified" | "partial" | "unverified";
export type Packages = Record<string, string>;

export type Option = {
  id: string;
  label: string;
  /** The version range generated code is written for. */
  version: string;
  help: string;
  adapterVersion: string;
  maturity: Maturity;
};

export const CATEGORIES: Record<
  Category,
  { label: string; help: string; options: Option[] }
> = {
  framework: {
    label: "Framework",
    help: "The library your app is built with. It decides how the component is written.",
    options: [
      {
        id: "react",
        label: "React",
        version: ">=18.0.0",
        help: "A function component with typed props.",
        adapterVersion: "2",
        maturity: "verified",
      },
    ],
  },
  css: {
    label: "CSS framework",
    help: "Utility classes that control layout and spacing, and styling when there is no component library.",
    options: [
      {
        id: "tailwind",
        label: "Tailwind CSS",
        version: "^4.0.0",
        help: "Utility classes written in the markup.",
        adapterVersion: "2",
        maturity: "verified",
      },
      {
        id: "bootstrap",
        label: "Bootstrap",
        version: "^5.3.0",
        help: "Bootstrap's classes, with a small stylesheet of extras.",
        adapterVersion: "1",
        maturity: "verified",
      },
      {
        id: "none",
        label: "None",
        version: "",
        help: "The component library does all the styling.",
        adapterVersion: "1",
        maturity: "verified",
      },
    ],
  },
  library: {
    label: "Component library",
    help: "Ready-made parts such as buttons and inputs, with their behaviour and look built in.",
    options: [
      {
        id: "none",
        label: "None",
        version: "",
        help: "Plain semantic HTML elements.",
        adapterVersion: "1",
        maturity: "verified",
      },
      {
        id: "mui",
        label: "Material UI",
        version: "^9.0.0",
        help: "Google's Material Design components for React.",
        adapterVersion: "1",
        maturity: "verified",
      },
      {
        id: "chakra",
        label: "Chakra UI",
        version: "^3.0.0",
        help: "Accessible components styled with props.",
        adapterVersion: "1",
        maturity: "verified",
      },
    ],
  },
  language: {
    label: "Language",
    help: "TypeScript checks types as you write. JavaScript is the same component without them.",
    options: [
      {
        id: "ts",
        label: "TypeScript",
        version: ">=5.0.0",
        help: "A .tsx file with exported types.",
        adapterVersion: "1",
        maturity: "verified",
      },
      {
        id: "js",
        label: "JavaScript",
        version: "ES2020",
        help: "A .jsx file, with type definitions beside it.",
        adapterVersion: "1",
        maturity: "verified",
      },
    ],
  },
};

/** Extension points that exist in the architecture but have no adapter yet. */
export const PLANNED_FRAMEWORKS = [
  "Vue",
  "Angular",
  "Svelte",
  "Plain HTML, CSS and JavaScript",
];

export type Ownership = {
  layout: string;
  components: string;
  tokens: string;
  precedence: string;
};

export type Combination = {
  css: string;
  library: string;
  status: Status;
  /** Why it is incompatible, or what the configuration is for. */
  reason: string;
  configuration: string[];
  ownership: Ownership | null;
  conflicts: string[];
  /** Installed by the user's app. */
  peerDependencies: Packages;
  capabilities: string[];
};

const CAPABILITIES = [
  "properties and variants",
  "interactive states",
  "events",
  "light and dark",
  "responsive layout",
];
const EMOTION = { "@emotion/react": "^11.0.0", "@emotion/styled": "^11.0.0" };

const supported = (entry: Omit<Combination, "capabilities">): Combination => ({
  ...entry,
  capabilities: CAPABILITIES,
});

const incompatible = (
  css: string,
  library: string,
  reason: string,
  conflicts: string[] = [],
): Combination => ({
  css,
  library,
  status: "incompatible",
  reason,
  conflicts,
  configuration: [],
  ownership: null,
  peerDependencies: {},
  capabilities: [],
});

/** Every CSS framework and library pairing, for React, in both languages. */
export const COMBINATIONS: Combination[] = [
  supported({
    css: "tailwind",
    library: "none",
    status: "compatible",
    reason: "",
    configuration: [
      "Set up Tailwind CSS v4, and keep the component inside the paths Tailwind scans.",
    ],
    ownership: {
      layout: "Tailwind CSS",
      components: "Tailwind CSS",
      tokens: "Tailwind CSS",
      precedence: "Tailwind utilities",
    },
    conflicts: [],
    peerDependencies: { tailwindcss: "^4.0.0" },
  }),
  supported({
    css: "bootstrap",
    library: "none",
    status: "configuration",
    reason: "Needs Bootstrap's stylesheet and the component's own.",
    configuration: [
      'Import "bootstrap/dist/css/bootstrap.min.css" once in your app.',
      'Import "./styles.css" after it.',
    ],
    ownership: {
      layout: "Bootstrap, plus grid classes in styles.css",
      components: "Bootstrap",
      tokens: "Bootstrap, with the accent colour in styles.css",
      precedence: "styles.css after Bootstrap",
    },
    conflicts: [],
    peerDependencies: { bootstrap: "^5.3.0" },
  }),
  supported({
    css: "none",
    library: "mui",
    status: "configuration",
    reason: "Needs Emotion and a theme provider around your app.",
    configuration: ["Wrap your app in the Providers component from providers."],
    ownership: {
      layout: "Material UI (sx)",
      components: "Material UI",
      tokens: "Material UI theme",
      precedence: "Material UI",
    },
    conflicts: [],
    peerDependencies: { "@mui/material": "^9.0.0", ...EMOTION },
  }),
  supported({
    css: "none",
    library: "chakra",
    status: "configuration",
    reason: "Needs Emotion and Chakra's provider around your app.",
    configuration: ["Wrap your app in the Providers component from providers."],
    ownership: {
      layout: "Chakra UI style props",
      components: "Chakra UI",
      tokens: "Chakra UI system",
      precedence: "Chakra UI",
    },
    conflicts: [],
    peerDependencies: {
      "@chakra-ui/react": "^3.0.0",
      "@emotion/react": "^11.0.0",
    },
  }),
  supported({
    css: "tailwind",
    library: "mui",
    status: "configuration",
    reason:
      "Allowed with fixed ownership: Tailwind lays out, Material UI styles the components.",
    configuration: [
      "Wrap your app in the Providers component, which puts Material UI in a CSS layer.",
      'Use "styles.css" as your Tailwind entry, so the layer order is declared first.',
    ],
    ownership: {
      layout: "Tailwind CSS",
      components: "Material UI",
      tokens: "Material UI theme",
      precedence:
        "theme, base, mui, components, utilities: layout utilities beat Material UI",
    },
    conflicts: [
      "Tailwind's reset sits in the base layer, below Material UI, so it cannot restyle components.",
    ],
    peerDependencies: {
      tailwindcss: "^4.0.0",
      "@mui/material": "^9.0.0",
      ...EMOTION,
    },
  }),
  incompatible(
    "tailwind",
    "chakra",
    "Tailwind CSS and Chakra UI each bring a global reset and their own design tokens, and Codo has no tested way to run both.",
    ["Two global resets", "Two token systems"],
  ),
  incompatible(
    "bootstrap",
    "mui",
    "Bootstrap styles plain elements globally, which changes Material UI's buttons, inputs and text.",
    ["Bootstrap Reboot overrides element styles", "Two sets of button styles"],
  ),
  incompatible(
    "bootstrap",
    "chakra",
    "Bootstrap styles plain elements globally, which changes Chakra UI's components.",
    ["Bootstrap Reboot overrides element styles", "Two sets of button styles"],
  ),
  incompatible(
    "none",
    "none",
    "Choose a CSS framework or a component library. Codo can't write plain CSS yet.",
  ),
];

const optionsOf = (category: Category) => CATEGORIES[category].options;
export const optionLabel = (category: Category, id: string) =>
  optionsOf(category).find((o) => o.id === id)?.label ?? id;

export type Verdict =
  | (Combination & { status: Exclude<Status, "incompatible"> })
  | (Combination & { status: "incompatible" });

/** The registry's answer for a selection. Unknown values are incompatible. */
export function evaluate(selection: Selection): Verdict {
  const { css, library } = selection;
  const unknown = (Object.keys(CATEGORIES) as Category[]).find(
    (category) =>
      !optionsOf(category).some((o) => o.id === selection[category]),
  );
  if (unknown)
    return incompatible(
      css,
      library,
      `${CATEGORIES[unknown].label} "${selection[unknown]}" isn't supported.`,
    ) as Verdict;
  return COMBINATIONS.find(
    (c) => c.css === css && c.library === library,
  ) as Verdict;
}

export const isSupported = (selection: Selection) =>
  evaluate(selection).status !== "incompatible";

/** Supported selections nearest to this one: fewest changes first. */
export function alternatives(selection: Selection, limit = 3): Selection[] {
  const distance = (c: Combination) =>
    Number(c.css !== selection.css) + Number(c.library !== selection.library);
  return COMBINATIONS.filter((c) => c.status !== "incompatible")
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, limit)
    .map(({ css, library }) => ({
      framework: "react",
      language: selection.language === "js" ? "js" : "ts",
      css,
      library,
    }));
}

/** "Tailwind CSS with Material UI", leaving out whichever is "None". */
export function stackName({
  css,
  library,
}: Pick<Selection, "css" | "library">): string {
  return [
    css === "none" ? null : optionLabel("css", css),
    library === "none" ? null : optionLabel("library", library),
  ]
    .filter(Boolean)
    .join(" with ");
}
