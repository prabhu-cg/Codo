import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { LinkButton } from "@/components/link-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NewProjectButton,
  ProjectMenu,
} from "@/features/projects/project-controls";
import { listProjects } from "@/features/projects/queries";
import { PROJECT_SORTS, projectListSchema } from "@/features/projects/schema";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage({
  searchParams,
}: PageProps<"/app/projects">) {
  const filters = projectListSchema.parse(await searchParams);
  const projects = await listProjects(filters);
  const archived = filters.view === "archived";

  return (
    <PageContainer>
      <PageHeader title="Projects" actions={<NewProjectButton />} />
      <div className="flex flex-wrap items-center gap-3">
        {/* A plain GET form: works before JavaScript and keeps state in the URL. */}
        <form
          role="search"
          className="flex flex-1 flex-wrap gap-2"
          key={`${filters.q}|${filters.sort}|${filters.view}`}
        >
          <Input
            type="search"
            name="q"
            defaultValue={filters.q}
            aria-label="Search projects"
            placeholder="Search projects"
            className="w-full sm:max-w-xs"
          />
          <select
            name="sort"
            defaultValue={filters.sort}
            aria-label="Sort by"
            className="border-input bg-card h-10 rounded-lg border text-sm"
          >
            {Object.entries(PROJECT_SORTS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <input type="hidden" name="view" value={filters.view} />
          <Button type="submit" variant="outline">
            Apply
          </Button>
        </form>
        <div className="flex gap-1">
          {(["active", "archived"] as const).map((view) => (
            <LinkButton
              key={view}
              href={`/app/projects?view=${view}`}
              size="sm"
              variant={filters.view === view ? "secondary" : "ghost"}
              aria-current={filters.view === view ? "page" : undefined}
            >
              {view === "active" ? "Active" : "Archived"}
            </LinkButton>
          ))}
        </div>
      </div>
      {projects.length ? (
        <ul className="bg-card rounded-card divide-y border">
          {projects.map((project) => (
            <li key={project.id} className="flex items-center gap-3 px-4 py-2">
              <Link
                href={`/app/projects/${project.id}`}
                className="text-foreground hover:text-primary-text min-w-0 flex-1 truncate py-1 text-sm font-semibold"
              >
                {project.name}
              </Link>
              <ProjectMenu
                id={project.id}
                name={project.name}
                archived={!!project.archivedAt}
              />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={
            filters.q
              ? "No projects match"
              : archived
                ? "Nothing archived"
                : "No projects yet"
          }
          action={
            filters.q ? (
              <LinkButton href="/app/projects" variant="outline">
                Clear search
              </LinkButton>
            ) : undefined
          }
        />
      )}
    </PageContainer>
  );
}
