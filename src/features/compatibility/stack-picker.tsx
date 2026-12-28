"use client";

import { Check, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  alternatives,
  CATEGORIES,
  type Category,
  evaluate,
  optionLabel,
  PLANNED_FRAMEWORKS,
  type Selection,
  stackName,
} from "./registry";

const ORDER: Category[] = ["framework", "css", "library", "language"];

/** What picking this option would clash with, if anything. */
function clash(selection: Selection, category: Category, id: string) {
  if (category !== "css" && category !== "library") return null;
  const next = { ...selection, [category]: id };
  if (evaluate(next).status !== "incompatible") return null;
  const other = category === "css" ? "library" : "css";
  return next[other] === "none"
    ? `Needs a ${CATEGORIES[other].label.toLowerCase()}`
    : `Not with ${optionLabel(other, next[other])}`;
}

/** One row of side-by-side choices, describing only the chosen one. */
function Choice({
  category,
  value,
  onChange,
}: {
  category: Category;
  value: Selection;
  onChange: (next: Selection) => void;
}) {
  const { label, options } = CATEGORIES[category];
  const chosen = options.find((o) => o.id === value[category]);
  const clashing = evaluate(value).status === "incompatible";
  // The other options that don't fit, grouped by why.
  const notes = new Map<string, string[]>();
  for (const option of options) {
    const note = clash(value, category, option.id);
    // A clash already has its own explanation under the rows.
    if (note && !clashing)
      notes.set(note, [...(notes.get(note) ?? []), option.label]);
  }

  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm font-semibold">{label}</legend>
      <div className="bg-secondary grid auto-cols-fr grid-flow-col gap-1 rounded-lg p-1">
        {options.map((option) => {
          const note = clash(value, category, option.id);
          const id = `${category}-${option.id}`;
          const checked = value[category] === option.id;
          return (
            <label
              key={option.id}
              className={cn(
                "relative flex min-h-9 items-center justify-center gap-1 rounded-md border border-transparent px-1 py-1 text-center text-xs sm:gap-1.5 sm:px-2 sm:text-sm",
                "has-focus-visible:ring-ring has-focus-visible:ring-2",
                checked
                  ? "bg-card border-primary text-foreground font-semibold"
                  : "text-muted-foreground hover:bg-card hover:text-foreground",
                checked && clashing && note && "border-destructive",
              )}
            >
              {/* The whole segment is the radio's target. */}
              <input
                type="radio"
                name={category}
                className="absolute inset-0 cursor-pointer appearance-none rounded-md outline-none"
                checked={checked}
                aria-labelledby={`${id}-name`}
                aria-describedby={`${id}-help`}
                onChange={() => onChange({ ...value, [category]: option.id })}
              />
              {note ? (
                <TriangleAlert
                  className="size-3 shrink-0 sm:size-3.5"
                  aria-hidden="true"
                />
              ) : checked ? (
                <Check
                  className="size-3 shrink-0 sm:size-3.5"
                  aria-hidden="true"
                />
              ) : null}
              <span id={`${id}-name`}>{option.label}</span>
              <span id={`${id}-help`} className="sr-only">
                {note ? `${note}. ` : null}
                {option.help}
              </span>
            </label>
          );
        })}
      </div>
      <p className="text-muted-foreground mt-1 text-xs">
        {chosen?.help}
        {category === "framework"
          ? ` Not available yet: ${PLANNED_FRAMEWORKS.join(", ")}.`
          : null}
      </p>
      {[...notes].map(([note, labels]) => (
        <p key={note} className="text-muted-foreground text-xs">
          <TriangleAlert
            className="mr-1 inline size-3 align-[-0.125em]"
            aria-hidden="true"
          />
          {labels.join(" and ")}: {note.charAt(0).toLowerCase() + note.slice(1)}
        </p>
      ))}
    </fieldset>
  );
}

/*
 * Every option stays selectable. One that doesn't fit says so before it is
 * picked, and picking it explains why and offers what would work.
 */
export function StackPicker({
  value,
  onChange,
}: {
  value: Selection;
  onChange: (next: Selection) => void;
}) {
  const verdict = evaluate(value);
  const ownership = verdict.ownership;
  const both = value.css !== "none" && value.library !== "none";

  return (
    <div className="space-y-4">
      {ORDER.map((category) => (
        <Choice
          key={category}
          category={category}
          value={value}
          onChange={onChange}
        />
      ))}

      {verdict.status === "incompatible" ? (
        <div
          role="alert"
          className="bg-destructive-soft space-y-2 rounded-lg border px-3 py-2"
        >
          <p className="text-destructive text-sm">{verdict.reason}</p>
          <div className="flex flex-wrap gap-2">
            {alternatives(value).map((next) => (
              <Button
                key={`${next.css}-${next.library}`}
                type="button"
                size="xs"
                variant="outline"
                onClick={() => onChange(next)}
              >
                Use {stackName(next)}
              </Button>
            ))}
          </div>
        </div>
      ) : (
        <div role="status" className="bg-surface rounded-lg border px-3 py-2">
          <p className="text-sm">
            <span className="font-semibold">
              {verdict.status === "compatible"
                ? "Compatible."
                : "Compatible with configuration."}
            </span>{" "}
            {verdict.reason}
          </p>
          <details className="mt-1">
            <summary className="cursor-pointer text-xs font-semibold">
              {both ? "Setup and styling ownership" : "Setup"}
            </summary>
            <ul className="text-muted-foreground mt-1 list-disc space-y-0.5 pl-4 text-xs">
              {verdict.configuration.map((step) => (
                <li key={step}>{step}</li>
              ))}
              {both && ownership ? (
                <>
                  <li>Layout: {ownership.layout}</li>
                  <li>Component styling: {ownership.components}</li>
                  <li>Tokens: {ownership.tokens}</li>
                  <li>CSS precedence: {ownership.precedence}</li>
                </>
              ) : null}
            </ul>
          </details>
        </div>
      )}
    </div>
  );
}
