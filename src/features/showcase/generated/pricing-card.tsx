"use client";

import { useState } from "react";

export interface PricingCardPlansItem {
  name: string;
  monthly: string;
  annual: string;
  features: string[];
  recommended: boolean;
}

export interface PricingCardProps {
  /** Array of pricing tier objects. */
  plans?: PricingCardPlansItem[];
  /** Emitted when a plan’s select button is clicked. */
  onSelectPlan?: (value: string) => void;
  className?: string;
}

/** Display three pricing tiers with toggleable billing periods and a highlighted recommended plan. */
export function PricingCard({
  plans = [
    {
      name: "Basic",
      monthly: "$9",
      annual: "$90",
      features: ["Feature A", "Feature B"],
      recommended: false,
    },
    {
      name: "Pro",
      monthly: "$19",
      annual: "$190",
      features: ["Feature A", "Feature B", "Feature C"],
      recommended: true,
    },
    {
      name: "Enterprise",
      monthly: "$49",
      annual: "$490",
      features: ["All Features", "Priority Support"],
      recommended: false,
    },
  ],
  onSelectPlan,
  className,
}: PricingCardProps) {
  const [billing, setBilling] = useState<string>("monthly");

  return (
    <div className={className}>
      <section className="flex flex-col gap-8 p-4 sm:p-8 mx-auto">
        <div className="flex flex-row items-center gap-2 mx-auto">
          <button
            className={
              String(billing) === "monthly"
                ? "inline-flex items-center justify-center px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 rounded-md focus-visible:outline-indigo-500 bg-indigo-600 text-white hover:bg-indigo-700"
                : "inline-flex items-center justify-center px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 rounded-md focus-visible:outline-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            }
            aria-label={"Show monthly pricing"}
            type="button"
            onClick={() => setBilling(String("monthly"))}
            aria-pressed={String(billing) === "monthly"}
          >
            {"Monthly"}
          </button>
          <button
            className={
              String(billing) === "annual"
                ? "inline-flex items-center justify-center px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 rounded-md focus-visible:outline-indigo-500 bg-indigo-600 text-white hover:bg-indigo-700"
                : "inline-flex items-center justify-center px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 rounded-md focus-visible:outline-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            }
            aria-label={"Show annual pricing"}
            type="button"
            onClick={() => setBilling(String("annual"))}
            aria-pressed={String(billing) === "annual"}
          >
            {"Annual"}
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mx-auto w-full max-w-5xl">
          {plans.map((item, index) => (
            <article
              key={index}
              className={[
                "bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg p-4 sm:p-8 flex flex-col gap-2",
                String(item.recommended) === "true"
                  ? "ring-2 ring-indigo-600"
                  : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <h2 className="text-xl font-semibold text-center">{item.name}</h2>
              {String(billing) === "monthly" ? (
                <p className="text-lg text-center font-semibold">
                  {item.monthly}
                </p>
              ) : null}
              {String(billing) === "annual" ? (
                <p className="text-lg text-center font-semibold">
                  {item.annual}
                </p>
              ) : null}
              <ul className="list-none p-0 flex flex-col gap-2">
                {item.features.map((entry, entryIndex) => (
                  <li key={entryIndex} className="text-sm">
                    {entry}
                  </li>
                ))}
              </ul>
              <button
                className="inline-flex items-center justify-center px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 rounded-md focus-visible:outline-indigo-500 bg-indigo-600 text-white hover:bg-indigo-700 w-full"
                aria-label={`Select ${item.name} plan`}
                type="button"
                onClick={() => onSelectPlan?.(String(item.name))}
              >
                {"Select"}
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export default PricingCard;
