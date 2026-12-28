import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const TONES = {
  paper: "",
  desk: "band-desk",
  ink: "band-ink",
  amber: "band-amber",
};

export const WRAP = "mx-auto w-full max-w-6xl px-4 sm:px-6";

/**
 * A full-width band. With a `title` it reads as two columns from `lg`: the
 * heading holds the left edge while the content runs on the right.
 */
export function Section({
  tone = "paper",
  id,
  title,
  description,
  children,
  className,
}: {
  tone?: keyof typeof TONES;
  id?: string;
  title?: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn("border-b", TONES[tone])}>
      <div
        className={cn(
          WRAP,
          "py-16 sm:py-24",
          title && "grid gap-10 lg:grid-cols-[19rem_1fr] lg:gap-16",
          className,
        )}
      >
        {title ? (
          <div className="space-y-4 self-start lg:sticky lg:top-24">
            <h2 className="text-3xl leading-tight text-balance sm:text-4xl">
              {title}
            </h2>
            {description ? (
              <p className="text-muted-foreground text-pretty">{description}</p>
            ) : null}
          </div>
        ) : null}
        {title ? <div className="min-w-0">{children}</div> : children}
      </div>
    </section>
  );
}

/** The top of every page but the home page. */
export function PageIntro({
  title,
  description,
  centered = false,
}: {
  title: string;
  description?: ReactNode;
  centered?: boolean;
}) {
  return (
    <div className="band-desk border-b">
      <div
        className={cn(
          WRAP,
          "grid gap-6 pt-20 pb-12 sm:pt-28",
          centered
            ? "justify-items-center text-center"
            : "items-end lg:grid-cols-2 lg:gap-16",
        )}
      >
        <h1 className="text-5xl leading-none text-balance sm:text-7xl">
          {title}
        </h1>
        {description ? (
          <p className="text-muted-foreground max-w-xl text-lg text-pretty">
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/** Ruled rows of short points: title on the left, explanation beside it. */
export function Points({
  items,
}: {
  items: { title: string; text: string; badge?: ReactNode }[];
}) {
  return (
    <ul className="border-b">
      {items.map((item) => (
        <li
          key={item.title}
          className="grid gap-2 border-t py-5 sm:grid-cols-[14rem_1fr] sm:gap-8"
        >
          <h3 className="text-foreground flex flex-wrap items-center gap-2 self-start font-sans text-base font-semibold">
            {item.title}
            {item.badge}
          </h3>
          <p className="text-muted-foreground max-w-[65ch] leading-relaxed">
            {item.text}
          </p>
        </li>
      ))}
    </ul>
  );
}
