"use client";

import { LinkButton } from "@/components/link-button";
import type { Example } from "./data";
import { DEMOS } from "./demos";

export function ExampleCard({ example }: { example: Example }) {
  const Demo = DEMOS[example.slug];
  return (
    <article className="bg-card rounded-card flex flex-col overflow-hidden border">
      <div className="bg-surface flex min-h-48 items-center justify-center border-b p-4">
        <Demo />
      </div>
      <div className="flex flex-1 flex-col items-start gap-1 p-5">
        <h3 className="text-foreground flex w-full items-baseline justify-between gap-2 font-semibold">
          {example.title}
          <span className="text-muted-foreground text-xs font-normal">
            {example.category}
          </span>
        </h3>
        <p className="text-muted-foreground flex-1 text-sm">
          {example.description}
        </p>
        <LinkButton
          href={`/app/new?example=${example.slug}`}
          variant="outline"
          size="sm"
          className="mt-3"
          prefetch={false}
          aria-label={`Build something like this: ${example.title}`}
        >
          Build something like this
        </LinkButton>
      </div>
    </article>
  );
}
