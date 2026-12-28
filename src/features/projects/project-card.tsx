import Link from "next/link";
import { Plus } from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";
import { ProjectMenu } from "./project-controls";
import { ProjectIcon } from "./project-icon";
import type { listProjects } from "./queries";

type Project = Awaited<ReturnType<typeof listProjects>>[number];

/*
 * The whole card opens the project, through the name's stretched link. Anything
 * else clickable sits above it.
 */
export function ProjectCard({
  project,
  now,
  heading: Heading = "h2",
}: {
  project: Project;
  now: Date;
  /** "h3" where the cards sit under a section heading. */
  heading?: "h2" | "h3";
}) {
  const total = project._count.components;
  const more = total - project.components.length;

  return (
    <li className="bg-card rounded-card hover:border-primary relative flex min-w-0 flex-col gap-3 border p-4">
      <div className="flex items-start justify-between gap-3">
        <ProjectIcon color={project.color} />
        <div className="relative z-10">
          <ProjectMenu
            id={project.id}
            name={project.name}
            description={project.description ?? ""}
            color={project.color}
            archived={!!project.archivedAt}
          />
        </div>
      </div>
      {/* Its own line, so the name has the card's full width. */}
      <div className="min-w-0">
        <Heading className="font-heading line-clamp-2 text-lg leading-snug break-words">
          <Link
            href={`/app/projects/${project.id}`}
            className="text-foreground after:rounded-card focus-visible:after:ring-ring outline-none after:absolute after:inset-0 focus-visible:after:ring-2"
          >
            {project.name}
          </Link>
        </Heading>
        <p className="text-muted-foreground text-xs">
          Updated {formatRelativeTime(project.updatedAt, now)}
        </p>
      </div>

      {project.description ? (
        <p className="text-muted-foreground line-clamp-2 text-sm">
          {project.description}
        </p>
      ) : null}

      <div className="mt-auto space-y-2 border-t pt-3">
        <p className="text-xs font-semibold">
          {total === 0
            ? "No components yet"
            : total === 1
              ? "1 component"
              : `${total} components`}
        </p>
        {total ? (
          <ul className="flex flex-wrap items-center gap-1.5">
            {project.components.map((component) => (
              <li key={component.id} className="max-w-full">
                <Link
                  href={`/app/components/${component.id}`}
                  className="bg-surface hover:bg-secondary text-foreground relative z-10 block truncate rounded-full border px-2.5 py-1 text-xs"
                >
                  {component.name}
                </Link>
              </li>
            ))}
            {more > 0 ? (
              <li className="text-muted-foreground text-xs">+{more} more</li>
            ) : null}
          </ul>
        ) : null}
        {project.archivedAt ? null : (
          <Link
            href={`/app/components?new=1&project=${project.id}`}
            className="text-primary-text relative z-10 inline-flex items-center gap-1 py-1 text-xs font-semibold hover:underline"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Add a component
          </Link>
        )}
      </div>
    </li>
  );
}
