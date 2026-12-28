import Link from "next/link";
import { optionLabel } from "@/features/compatibility/registry";
import { formatRelativeTime } from "@/lib/utils";
import type { listComponents } from "./queries";

type Item = Awaited<ReturnType<typeof listComponents>>[number];

/** The project's colour as a dot, its name as a link above the card's own. */
function Project({ project }: { project: Item["project"] }) {
  if (!project) return <dd className="text-muted-foreground">None</dd>;
  return (
    <dd className="min-w-0">
      <span className="flex items-center gap-1.5">
        <span
          aria-hidden="true"
          data-project-color={project.color}
          className="size-2 shrink-0 rounded-full bg-(--project-ink,var(--primary-text))"
        />
        <Link
          href={`/app/projects/${project.id}`}
          className="text-foreground relative z-10 truncate hover:underline"
        >
          {project.name}
        </Link>
      </span>
      {project.description ? (
        <span className="text-muted-foreground block truncate">
          {project.description}
        </span>
      ) : null}
    </dd>
  );
}

/** Components as cards, four across at most. The whole card opens one. */
export function ComponentList({
  items,
  showProject = true,
}: {
  items: Item[];
  /** Off on a project's own page, where every card would say the same. */
  showProject?: boolean;
}) {
  const now = new Date();
  return (
    <div className="@container">
      <ul className="grid grid-cols-1 gap-4 @xl:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4">
        {items.map((item) => (
          <li
            key={item.id}
            className="bg-card rounded-card hover:border-primary relative flex min-w-0 flex-col border p-5"
          >
            <h2 className="font-heading text-lg leading-snug break-words">
              <Link
                href={`/app/components/${item.id}`}
                className="text-foreground after:rounded-card focus-visible:after:ring-ring outline-none after:absolute after:inset-0 focus-visible:after:ring-2"
              >
                {item.name}
              </Link>
            </h2>
            <p className="text-muted-foreground mt-1.5 mb-5 line-clamp-2 text-sm">
              {item.prompt}
            </p>
            <dl className="[&_dt]:text-muted-foreground mt-auto grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 border-t pt-4 text-xs">
              {showProject ? (
                <>
                  <dt>Project</dt>
                  <Project project={item.project} />
                </>
              ) : null}
              <dt>Stack</dt>
              <dd className="text-foreground">
                {[
                  item.language === "ts" ? "TypeScript" : "JavaScript",
                  item.css !== "none" && optionLabel("css", item.css),
                  item.library !== "none" &&
                    optionLabel("library", item.library),
                ]
                  .filter(Boolean)
                  .join(", ")}
              </dd>
              <dt>Version</dt>
              <dd className="text-foreground">
                {item.currentNumber}
                {item.draft ? (
                  <span className="text-primary-text font-semibold">
                    {" "}
                    · Unsaved edits
                  </span>
                ) : null}
              </dd>
              <dt>Updated</dt>
              <dd className="text-foreground">
                {formatRelativeTime(item.updatedAt, now)}
              </dd>
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}
