import { FolderKanban } from "lucide-react";
import { cn } from "@/lib/utils";

/** The Projects icon, in the colour chosen for this project. */
export function ProjectIcon({
  color,
  className,
}: {
  color: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      data-project-color={color}
      className={cn(
        // The fallbacks keep the circle if a colour is ever unknown.
        "flex size-10 shrink-0 items-center justify-center rounded-full border border-current/25 bg-(--project-soft,var(--primary-soft)) text-(--project-ink,var(--primary-text))",
        className,
      )}
    >
      <FolderKanban className="size-5" />
    </span>
  );
}
