import {
  BRACE_PATHS,
  CUBE_PATHS,
  MARK_AMBER,
  MARK_VIEWBOX,
} from "@/components/branding/mark-paths";
import { cn } from "@/lib/utils";

/**
 * Amber cube between braces. The braces are black on light and follow the text
 * colour on dark. `mono` draws the whole mark in the current text colour.
 */
export function CodoMark({
  mono = false,
  className,
}: {
  mono?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox={MARK_VIEWBOX}
      className={cn("h-6 w-auto shrink-0", className)}
      aria-hidden="true"
    >
      <g fill={mono ? "currentColor" : MARK_AMBER}>
        {CUBE_PATHS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <g className={mono ? "fill-current" : "dark:fill-foreground fill-black"}>
        {BRACE_PATHS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </svg>
  );
}

/** Primary logo (mark and wordmark), or the compact mark alone. */
export function CodoLogo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <CodoMark />
      <span
        className={cn(
          "font-display text-2xl leading-none",
          compact && "sr-only",
        )}
      >
        Codo
      </span>
    </span>
  );
}
