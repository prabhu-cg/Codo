import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The one page width and gutter for application pages. */
export function PageContainer({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[1440px] space-y-6 px-4 py-8 sm:px-6 lg:px-8",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Title, description and primary actions; actions sit top right from `sm`. */
export function PageHeader({
  title,
  description,
  actions,
  icon,
}: {
  title: string;
  /** A mark for the thing the page is about, left of its title. */
  icon?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        {icon}
        <div className="min-w-0 flex-1">
          <h1 className="text-[28px] leading-tight break-words">{title}</h1>
          {description ? (
            <p className="text-muted-foreground mt-1 max-w-2xl text-sm">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      {actions ? <div className="flex shrink-0 gap-2">{actions}</div> : null}
    </div>
  );
}
