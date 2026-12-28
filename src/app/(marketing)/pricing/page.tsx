import { PlanGrid } from "@/components/marketing/plan-grid";
import {
  Points,
  Section,
  SectionHeading,
} from "@/components/marketing/section";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata(
  "Pricing",
  "Planned Codo plans: Free, Starter, Pro and Studio, with managed AI allowances and bring-your-own-key.",
  "/pricing",
);

export default function PricingPage() {
  return (
    <>
      <Section desk>
        <SectionHeading
          as="h1"
          title="Pricing"
          description="Planned launch plans. Only the Free plan is available today; paid plans and some listed features are not yet, and prices and limits may change."
        />
        <h2 className="sr-only">Plans</h2>
        <PlanGrid detailed />
      </Section>
      <Section>
        <SectionHeading title="Two ways to use AI" />
        <Points
          columns={2}
          items={[
            {
              title: "Managed AI allowance",
              text: "Each generation through Codo's provider counts against your plan's monthly number. The allowance resets every month and no plan is unlimited.",
            },
            {
              title: "Bring your own key",
              text: "Available on every plan. You pay your provider directly and use no managed credits. Codo's own resource limits still apply.",
            },
          ]}
        />
      </Section>
    </>
  );
}
