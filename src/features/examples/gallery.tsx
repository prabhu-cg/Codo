"use client";

import { useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EXAMPLES, filterExamples } from "./data";
import { ExampleCard } from "./example-card";

export function Gallery() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const results = filterExamples(query, category);

  return (
    <div className="space-y-6">
      <Input
        type="search"
        aria-label="Search examples"
        placeholder="Search examples"
        className="mx-auto max-w-sm"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div
        role="group"
        aria-label="Category"
        className="flex flex-wrap justify-center gap-1.5"
      >
        {["All", ...EXAMPLES.map((e) => e.category)].map((name) => (
          <Button
            key={name}
            size="sm"
            variant={name === category ? "default" : "outline"}
            aria-pressed={name === category}
            onClick={() => setCategory(name)}
          >
            {name}
          </Button>
        ))}
      </div>
      <p className="sr-only" role="status">
        {results.length} examples shown
      </p>
      {results.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((example) => (
            <ExampleCard key={example.slug} example={example} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No examples match"
          action={
            <Button
              variant="outline"
              onClick={() => {
                setQuery("");
                setCategory("All");
              }}
            >
              Clear filters
            </Button>
          }
        />
      )}
    </div>
  );
}
