"use client";

import { useId, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const DENSITY = { Comfortable: "p-6 space-y-4", Compact: "p-4 space-y-2" };
type Density = keyof typeof DENSITY;
const STATES = ["Default", "Loading", "Disabled"] as const;

/**
 * A hand-built picture of the planned workbench that really works: the fields
 * change the preview and the code. Nothing here is AI generated.
 */
export function DemoWorkbench() {
  const id = useId();
  const [title, setTitle] = useState("Team plan");
  const [density, setDensity] = useState<Density>("Comfortable");
  const [state, setState] = useState<(typeof STATES)[number]>("Default");

  const field =
    "border-input bg-card focus-visible:border-ring focus-visible:ring-ring/30 h-10 w-full rounded-lg border px-3 text-sm outline-none focus-visible:ring-3";

  return (
    <figure className="bg-card rounded-card overflow-hidden border text-left">
      <figcaption className="bg-surface text-muted-foreground border-b px-4 py-2.5 text-xs font-semibold">
        Interactive demonstration · hand-built, not AI generated
      </figcaption>
      <div className="grid lg:grid-cols-[1fr_16rem]">
        <div className="bg-surface flex min-h-72 items-center justify-center p-6">
          <div
            className={cn(
              "bg-card rounded-card w-full max-w-64 border",
              DENSITY[density],
            )}
            aria-busy={state === "Loading"}
          >
            {state === "Loading" ? (
              <div className="space-y-3">
                <p className="sr-only">Loading</p>
                <div className="bg-muted h-4 w-1/2 rounded" />
                <div className="bg-muted h-8 w-2/3 rounded" />
                <div className="bg-muted h-10 rounded-full" />
              </div>
            ) : (
              <>
                <p className="text-foreground font-semibold break-words">
                  {title || "Untitled"}
                </p>
                <p className="text-foreground text-3xl font-semibold">
                  ₹999
                  <span className="text-muted-foreground text-sm font-normal">
                    /month
                  </span>
                </p>
                <ul className="text-muted-foreground space-y-1 text-sm">
                  {["Unlimited projects", "Shared library"].map((line) => (
                    <li key={line} className="flex items-center gap-2">
                      <Check
                        className="text-primary-text size-4"
                        aria-hidden="true"
                      />
                      {line}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={state === "Disabled"}
                  className="bg-primary text-primary-foreground hover:bg-primary-hover h-10 w-full rounded-full text-sm font-semibold disabled:opacity-50"
                >
                  Choose plan
                </button>
              </>
            )}
          </div>
        </div>
        <div className="space-y-4 border-t p-4 lg:border-t-0 lg:border-l">
          <div className="space-y-1.5">
            <label htmlFor={`${id}-title`} className="text-xs font-semibold">
              Title
            </label>
            <input
              id={`${id}-title`}
              className={field}
              value={title}
              maxLength={32}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor={`${id}-density`} className="text-xs font-semibold">
              Variant
            </label>
            <select
              id={`${id}-density`}
              className={field}
              value={density}
              onChange={(e) => setDensity(e.target.value as Density)}
            >
              {Object.keys(DENSITY).map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor={`${id}-state`} className="text-xs font-semibold">
              State
            </label>
            <select
              id={`${id}-state`}
              className={field}
              value={state}
              onChange={(e) =>
                setState(e.target.value as (typeof STATES)[number])
              }
            >
              {STATES.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
      <pre
        tabIndex={0}
        aria-label="Example usage code"
        className="bg-surface text-foreground overflow-x-auto border-t p-4 font-mono text-xs"
      >
        {`<PricingCard\n  title=${JSON.stringify(title)}\n  variant="${density.toLowerCase()}"\n  state="${state.toLowerCase()}"\n/>`}
      </pre>
    </figure>
  );
}
