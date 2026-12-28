export const EXAMPLES = [
  {
    slug: "buttons",
    category: "Buttons",
    title: "Action buttons",
    description: "Primary, outline and loading actions.",
  },
  {
    slug: "cards",
    category: "Cards",
    title: "Profile card",
    description: "A person with a follow toggle.",
  },
  {
    slug: "pricing-cards",
    category: "Pricing cards",
    title: "Billing toggle card",
    description: "Monthly and yearly price.",
  },
  {
    slug: "navigation",
    category: "Navigation",
    title: "Segmented navigation",
    description: "A bar with a current page.",
  },
  {
    slug: "forms",
    category: "Forms",
    title: "Newsletter form",
    description: "Validation and a success state.",
  },
  {
    slug: "tables",
    category: "Tables",
    title: "Sortable table",
    description: "Sort rows by a column.",
  },
  {
    slug: "tabs",
    category: "Tabs",
    title: "Content tabs",
    description: "Keyboard-friendly tab panels.",
  },
  {
    slug: "dialogs",
    category: "Dialogs",
    title: "Confirm dialog",
    description: "Focus-trapped confirmation.",
  },
  {
    slug: "alerts",
    category: "Alerts",
    title: "Status alerts",
    description: "Success, warning and error messages.",
  },
  {
    slug: "filters",
    category: "Filters",
    title: "Filter chips",
    description: "Toggle filters and see results.",
  },
  {
    slug: "search",
    category: "Search",
    title: "Instant search",
    description: "A list that filters as you type.",
  },
  {
    slug: "dashboards",
    category: "Dashboards",
    title: "Stat tiles",
    description: "A small summary with a range switch.",
  },
] as const;

export type Example = (typeof EXAMPLES)[number];
export type ExampleSlug = Example["slug"];

export function findExample(slug: unknown): Example | undefined {
  return EXAMPLES.find((e) => e.slug === slug);
}

export function filterExamples(query: string, category: string): Example[] {
  const q = query.trim().toLowerCase();
  return EXAMPLES.filter(
    (e) =>
      (category === "All" || e.category === category) &&
      `${e.title} ${e.description} ${e.category}`.toLowerCase().includes(q),
  );
}
