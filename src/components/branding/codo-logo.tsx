import { MARK_BLOCK, MARK_PATHS } from "@/components/branding/mark-paths";
import { cn } from "@/lib/utils";

/** `mono` draws the mark in the current text colour instead of butter amber. */
export function CodoMark({
  mono = false,
  className,
}: {
  mono?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={cn(
        "size-7",
        mono ? "fill-current" : "fill-primary",
        className,
      )}
      aria-hidden="true"
    >
      {MARK_PATHS.map((d) => (
        <path key={d} d={d} />
      ))}
      <rect
        x={MARK_BLOCK.x}
        y={MARK_BLOCK.y}
        width={MARK_BLOCK.size}
        height={MARK_BLOCK.size}
        rx={MARK_BLOCK.radius}
      />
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
