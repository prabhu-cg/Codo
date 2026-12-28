"use client";

import { Button } from "@/components/ui/button";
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
    <div className="space-y-4 border-t pt-4">
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        {ORDER.map((category) => (
          <fieldset key={category} className="min-w-0 space-y-1.5">
            <legend className="text-sm font-semibold">
              {CATEGORIES[category].label}
            </legend>
            <p className="text-muted-foreground text-xs">
              {CATEGORIES[category].help}
            </p>
            {CATEGORIES[category].options.map((option) => {
              const note = clash(value, category, option.id);
              const id = `${category}-${option.id}`;
              return (
                <label
                  key={option.id}
                  htmlFor={id}
                  className="has-checked:border-primary flex cursor-pointer gap-2 rounded-lg border px-3 py-2"
                >
                  <input
                    id={id}
                    type="radio"
                    name={category}
                    className="accent-primary mt-0.5"
                    checked={value[category] === option.id}
                    aria-labelledby={`${id}-name`}
                    aria-describedby={`${id}-help`}
                    onChange={() =>
                      onChange({ ...value, [category]: option.id })
                    }
                  />
                  <span className="min-w-0 text-sm">
                    <span id={`${id}-name`}>{option.label}</span>
                    <span
                      id={`${id}-help`}
                      className="text-muted-foreground block text-xs"
                    >
                      {note ? (
                        <span className="text-foreground font-semibold">
                          {note}.{" "}
                        </span>
                      ) : null}
                      {option.help}
                    </span>
                  </span>
                </label>
              );
            })}
            {category === "framework" ? (
              <p className="text-muted-foreground text-xs">
                Not available yet: {PLANNED_FRAMEWORKS.join(", ")}.
              </p>
            ) : null}
          </fieldset>
        ))}
      </div>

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
