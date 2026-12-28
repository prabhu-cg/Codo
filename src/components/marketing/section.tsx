import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A full-width band; pages alternate `desk` and paper. */
export function Section({
  desk = false,
  id,
  children,
  className,
}: {
  desk?: boolean;
  id?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn("border-b", desk && "band-desk")}>
      <div
        className={cn(
          "mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20",
          className,
        )}
      >
        {children}
      </div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  as: Heading = "h2",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className="mx-auto mb-10 max-w-2xl space-y-3 text-center">
      {eyebrow ? (
        <p className="text-primary-text text-sm font-semibold">{eyebrow}</p>
      ) : null}
      <Heading
        className={cn(
          "text-balance",
          Heading === "h1" ? "text-4xl sm:text-5xl" : "text-3xl sm:text-4xl",
        )}
      >
        {title}
      </Heading>
      {description ? (
        <p className="text-muted-foreground text-lg text-balance">
          {description}
        </p>
      ) : null}
    </div>
  );
}

/** A hairline-divided list of short points: no boxed, identical cards. */
export function Points({
  items,
  columns = 3,
}: {
  items: { title: string; text: string; badge?: ReactNode }[];
  columns?: 2 | 3;
}) {
  return (
    <ul
      className={cn(
        "grid gap-x-10 gap-y-8 sm:grid-cols-2",
        columns === 3 && "lg:grid-cols-3",
      )}
    >
      {items.map((item) => (
        <li key={item.title} className="border-t pt-4">
          <h3 className="text-foreground flex flex-wrap items-center gap-2 text-base font-semibold">
            {item.title}
            {item.badge}
          </h3>
          <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">
            {item.text}
          </p>
        </li>
      ))}
    </ul>
  );
}
