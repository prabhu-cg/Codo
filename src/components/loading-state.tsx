import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder lines with an announcement for screen readers. */
export function LoadingState({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-6 w-1/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}
