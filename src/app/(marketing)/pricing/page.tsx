import { PlanGrid } from "@/components/marketing/plan-grid";
import { Points, Section, PageIntro } from "@/components/marketing/section";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata(
  "Pricing",
  "Planned Codo plans: Free, Starter, Pro and Studio, with managed AI allowances and bring-your-own-key.",
  "/pricing",
);

export default function PricingPage() {
  return (
    <>
      <PageIntro
        title="Pricing"
        description="Planned launch plans. Only the Free plan is available today; paid plans and some listed features are not yet, and prices and limits may change."
      />
      <Section>
        <h2 className="sr-only">Plans</h2>
        <PlanGrid detailed />
      </Section>
      <Section tone="desk" title="Two ways to use AI">
        <Points
          items={[
            {
              title: "Managed AI allowance",
              text: "Each generation through Codo's provider counts against your plan's monthly number. The allowance resets every month and no plan is unlimited.",
            },
            {
              title: "Bring your own key",
              text: "In development, for every plan. You will pay your provider directly and use no managed credits. Codo's own resource limits will still apply.",
            },
          ]}
        />
      </Section>
    </>
  );
}
