import { headers } from "next/headers";
import { LinkButton } from "@/components/link-button";
import { currencyFor, formatPrice, PLANS } from "@/lib/plans";

export async function PlanGrid({ detailed = false }: { detailed?: boolean }) {
  // Vercel sets this from the visitor's IP address. The address is not stored.
  const country = (await headers()).get("x-vercel-ip-country");
  const currency = currencyFor(country);
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {PLANS.map((plan) => (
        <div
          key={plan.key}
          className="bg-card rounded-card flex flex-col border p-5"
        >
          <h3 className="text-foreground font-semibold">{plan.name}</h3>
          <p className="text-foreground mt-2 text-3xl font-semibold tabular-nums">
            {formatPrice(plan.price[currency], currency)}
            <span className="text-muted-foreground text-sm font-normal">
              /month
            </span>
          </p>
          <p className="text-muted-foreground mt-1 text-sm">
            {plan.managedGenerations} managed generations a month
          </p>
          {detailed ? (
            <>
              <p className="text-foreground mt-5 text-xs font-semibold">
                Planned for launch
              </p>
              <ul className="text-muted-foreground mt-2 flex-1 space-y-2 text-sm">
                {plan.features.map((feature) => (
                  <li key={feature} className="border-t pt-2">
                    {feature}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {plan.key === "free" ? (
            <LinkButton href="/signup" className="mt-5">
              Start building free
            </LinkButton>
          ) : (
            <p className="bg-secondary text-muted-foreground mt-5 flex h-10 items-center justify-center rounded-full text-sm">
              Not on sale yet
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
