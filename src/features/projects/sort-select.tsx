"use client";

import { PROJECT_SORTS, type ProjectSort } from "./schema";

/** Sorts as soon as it changes; without JavaScript the form's button does it. */
export function SortSelect({ value }: { value: ProjectSort }) {
  return (
    <select
      name="sort"
      defaultValue={value}
      aria-label="Sort by"
      className="border-input bg-card h-10 rounded-lg border text-sm"
      onChange={(event) => event.currentTarget.form?.requestSubmit()}
    >
      {Object.entries(PROJECT_SORTS).map(([id, label]) => (
        <option key={id} value={id}>
          {label}
        </option>
      ))}
    </select>
  );
}
