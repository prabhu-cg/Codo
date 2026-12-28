/**
 * The one place plan prices and limits are written in code. These are launch
 * hypotheses. Database-backed plan rows and enforcement arrive with the
 * entitlement service (see docs/phase-plan.md).
 */
export const PLANS = [
  {
    key: "free",
    name: "Free",
    price: { INR: 0, GBP: 0 },
    managedGenerations: 10,
    features: [
      "Bring your own AI key",
      "React generation",
      "Tailwind CSS and Bootstrap",
      "Basic preview and export",
      "Limited saved projects",
    ],
  },
  {
    key: "starter",
    name: "Starter",
    price: { INR: 499, GBP: 5 },
    managedGenerations: 100,
    features: [
      "Bring your own AI key",
      "More saved projects",
      "Variants and states",
      "Responsive preview",
      "Documentation and expanded export",
    ],
  },
  {
    key: "pro",
    name: "Pro",
    price: { INR: 999, GBP: 10 },
    managedGenerations: 300,
    features: [
      "Bring your own AI key",
      "Advanced refinement",
      "Component library support",
      "Design token mapping",
      "Accessibility checks and advanced export",
    ],
  },
  {
    key: "studio",
    name: "Studio",
    price: { INR: 1999, GBP: 19 },
    managedGenerations: 800,
    features: [
      "Bring your own AI key",
      "Team workspaces and shared libraries",
      "Collaboration",
      "Advanced design-system workflows",
      "Custom adapters",
    ],
  },
] as const;

export const FREE_PLAN = PLANS[0];

export type Currency = keyof (typeof PLANS)[number]["price"];

/** Rupees in India, pounds everywhere else, including when unknown. */
export const currencyFor = (country: string | null): Currency =>
  country === "IN" ? "INR" : "GBP";

export function formatPrice(amount: number, currency: Currency): string {
  return currency === "INR"
    ? `₹${amount.toLocaleString("en-IN")}`
    : `£${amount.toLocaleString("en-GB")}`;
}
