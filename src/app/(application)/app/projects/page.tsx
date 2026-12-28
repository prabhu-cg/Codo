import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { LinkButton } from "@/components/link-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProjectCard } from "@/features/projects/project-card";
import { NewProjectButton } from "@/features/projects/project-controls";
import { listProjects } from "@/features/projects/queries";
import { projectListSchema } from "@/features/projects/schema";
import { SortSelect } from "@/features/projects/sort-select";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage({
  searchParams,
}: PageProps<"/app/projects">) {
  const filters = projectListSchema.parse(await searchParams);
  const projects = await listProjects(filters);
  const archived = filters.view === "archived";
  const now = new Date();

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
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <Input
              type="search"
              name="q"
              defaultValue={filters.q}
              aria-label="Search projects"
              placeholder="Search projects"
              className="pl-9"
            />
          </div>
          <SortSelect value={filters.sort} />
          <input type="hidden" name="view" value={filters.view} />
          {/* Enter searches; this is for browsers without JavaScript. */}
          <noscript>
            <Button type="submit" variant="outline">
              Apply
            </Button>
          </noscript>
        </form>
        <div className="bg-secondary flex gap-1 rounded-full p-1">
          {(["active", "archived"] as const).map((view) => (
            <LinkButton
              key={view}
              href={`/app/projects?view=${view}`}
              size="sm"
              variant="ghost"
              className={cn(filters.view === view && "bg-card border-primary")}
              aria-current={filters.view === view ? "page" : undefined}
            >
              {view === "active" ? "Active" : "Archived"}
            </LinkButton>
          ))}
        </div>
      </div>
      {projects.length ? (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} now={now} />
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
          description={
            filters.q || archived
              ? undefined
              : "Projects group the components you make."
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
