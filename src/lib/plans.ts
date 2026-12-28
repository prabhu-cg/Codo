/**
 * The one place plan prices and limits are written in code. These are launch
 * hypotheses. Database-backed plan rows and enforcement arrive with the
 * entitlement service (see docs/phase-plan.md).
 */
export const PLANS = [
  {
    key: "free",
    name: "Free",
    price: 0,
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
    price: 5,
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
    price: 10,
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
    price: 19,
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

/** Prices are in pounds sterling. */
export const formatPrice = (amount: number) =>
  `£${amount.toLocaleString("en-GB")}`;
