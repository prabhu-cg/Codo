"use client";

import { useRouter } from "next/navigation";
import { useState, type ComponentType } from "react";
import { LinkButton } from "@/components/link-button";
import { authPath } from "@/lib/safe-next";
import { cn } from "@/lib/utils";
import { PricingCard } from "./generated/pricing-card";
import { SignUpForm } from "./generated/sign-up-form";
import { DismissibleStatusAlerts } from "./generated/status-alerts";
import { SHOWCASE } from "./sources";

const PREVIEW: Record<(typeof SHOWCASE)[number]["key"], ComponentType> = {
  pricing: PricingCard,
  signup: SignUpForm,
  alerts: DismissibleStatusAlerts,
};

/**
 * The home page's demonstration: components Codo generated, running, with
 * their source. Typing your own prompt carries it through sign-up.
 */
export function Bench() {
  const router = useRouter();
  const [item, setItem] = useState<(typeof SHOWCASE)[number]>(SHOWCASE[0]);
  const [prompt, setPrompt] = useState<string>(SHOWCASE[0].prompt);
  const Preview = PREVIEW[item.key];

  return (
    <div>
      <form
        className="bg-card border-primary focus-within:ring-primary/30 mx-auto flex max-w-3xl flex-col gap-2 rounded-[28px] border-2 p-2 focus-within:ring-4 sm:flex-row sm:items-center"
        onSubmit={(event) => {
          event.preventDefault();
          const next = `/app/new?prompt=${encodeURIComponent(prompt.trim())}`;
          router.push(authPath("signup", next));
        }}
      >
        <textarea
          aria-label="Describe a component"
          rows={2}
          required
          minLength={12}
          maxLength={500}
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          onKeyDown={(event) => {
            // Enter submits, as in a search box; Shift+Enter adds a line.
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          className="text-foreground caret-primary-text field-sizing-content min-h-12 flex-1 resize-none bg-transparent px-4 py-3 text-left text-base leading-6 outline-none"
        />
        <button
          type="submit"
          className="bg-primary text-primary-foreground hover:bg-primary-hover focus-visible:outline-ring h-12 shrink-0 rounded-full px-7 font-bold focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Generate free
        </button>
      </form>

      <div
        role="group"
        aria-label="Examples Codo generated"
        className="mt-4 flex flex-wrap items-center justify-center gap-2"
      >
        {SHOWCASE.map((option) => (
          <button
            key={option.key}
            type="button"
            aria-pressed={option.key === item.key}
            onClick={() => {
              setItem(option);
              setPrompt(option.prompt);
            }}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
              option.key === item.key
                ? "bg-foreground text-background border-foreground"
                : "bg-card hover:border-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      <figure className="bg-card rounded-card mt-8 overflow-hidden border text-left shadow-(--shadow-raised)">
        <div className="grid xl:grid-cols-[1fr_26rem]">
          <div
            className="flex min-h-[26rem] items-center justify-center p-4 sm:p-8"
            aria-live="polite"
          >
            <div key={item.key} className="bench-arrive bench-preview w-full">
              <Preview />
            </div>
          </div>
          <div className="code-pane flex max-h-[26rem] min-w-0 flex-col xl:max-h-[34rem]">
            <p className="text-primary-text border-b px-5 py-3 font-mono text-xs">
              {item.file}
            </p>
            <pre
              tabIndex={0}
              aria-label={`Source of ${item.file}`}
              className="min-h-0 flex-1 overflow-auto p-5 font-mono text-xs leading-relaxed"
            >
              {item.code}
            </pre>
          </div>
        </div>
        <figcaption className="text-muted-foreground flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 text-sm">
          <span>
            Codo generated this component and its code from the prompt above.
            Click it.
          </span>
          <LinkButton
            href={authPath("signup", "/app/new")}
            variant="outline"
            size="sm"
            prefetch={false}
          >
            Make your own
          </LinkButton>
        </figcaption>
      </figure>
    </div>
  );
}
