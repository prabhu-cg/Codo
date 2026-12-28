import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { stackName } from "@/features/compatibility/registry";
import { EXAMPLES } from "@/features/examples/data";
import { NewComponent } from "@/features/generation/new-component";
import { getNewComponentContext } from "@/features/generation/new-component-context";
import { getUsage, listComponents } from "@/features/generation/queries";
import { getProfile } from "@/features/profile/queries";
import { ProjectCard } from "@/features/projects/project-card";
import { NewProjectButton } from "@/features/projects/project-controls";
import { listProjects } from "@/features/projects/queries";
import { getActiveAI } from "@/features/providers/queries";
import { FREE_PLAN } from "@/lib/plans";
import { formatRelativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

/** Offered until the first component exists. */
const STARTERS = ["pricing-cards", "forms", "tables"];

const list = "bg-card rounded-card divide-y overflow-hidden border";
const row = "hover:bg-surface flex items-center gap-3 px-4 py-3";
const link = "text-primary-text text-sm font-semibold underline";

function Heading({
  title,
  href,
  all,
}: {
  title: string;
  href: string;
  all: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <h2 className="text-xl">{title}</h2>
      <Link href={href} className={link}>
        {all}
      </Link>
    </div>
  );
}

export default async function DashboardPage() {
  const profile = await getProfile();
  if (!profile.onboardedAt) redirect("/app/onboarding");
  const [projects, components, usage, ai, context] = await Promise.all([
    listProjects({ take: 3 }),
    listComponents(undefined, 5),
    getUsage(),
    getActiveAI(),
    getNewComponentContext(),
  ]);
  const now = new Date();
  const resets = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1),
  ).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });

  return (
    <PageContainer>
      <PageHeader
        title={`Welcome, ${profile.displayName}`}
        actions={<NewComponent {...context} />}
      />
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-8">
          {projects.length ? (
            <>
              <section className="space-y-3">
                <Heading
                  title={
                    components.length
                      ? "Recent components"
                      : "Make your first component"
                  }
                  href={components.length ? "/app/components" : "/examples"}
                  all={components.length ? "All components" : "More examples"}
                />
                <ul className={list}>
                  {components.length
                    ? components.map((item) => (
                        <li key={item.id}>
                          <Link
                            href={`/app/components/${item.id}`}
                            className={row}
                          >
                            <span className="min-w-0 flex-1">
                              <span className="text-foreground block truncate text-sm font-semibold">
                                {item.name}
                              </span>
                              <span className="text-muted-foreground block truncate text-xs">
                                {[
                                  item.project?.name,
                                  stackName(item),
                                  item.language === "ts"
                                    ? "TypeScript"
                                    : "JavaScript",
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            </span>
                            <span className="text-muted-foreground shrink-0 text-xs">
                              {formatRelativeTime(item.updatedAt, now)}
                            </span>
                          </Link>
                        </li>
                      ))
                    : EXAMPLES.filter((e) => STARTERS.includes(e.slug)).map(
                        (example) => (
                          <li key={example.slug}>
                            <Link
                              href={`/app/components?new=1&example=${example.slug}&project=${projects[0].id}`}
                              className={row}
                            >
                              <span className="min-w-0 flex-1">
                                <span className="text-foreground block text-sm font-semibold">
                                  {example.title}
                                </span>
                                <span className="text-muted-foreground block text-xs">
                                  {example.description}
                                </span>
                              </span>
                              <ChevronRight
                                className="text-muted-foreground size-4 shrink-0"
                                aria-hidden="true"
                              />
                            </Link>
                          </li>
                        ),
                      )}
                </ul>
              </section>
              <section className="space-y-3">
                <Heading
                  title="Recent projects"
                  href="/app/projects"
                  all="All projects"
                />
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {projects.map((project) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      now={now}
                      heading="h3"
                    />
                  ))}
                </ul>
              </section>
            </>
          ) : (
            <EmptyState
              title="No projects yet"
              description="Projects group the components you make. Create one to get started."
              action={<NewProjectButton />}
            />
          )}
        </div>

        <aside
          aria-label="Your account"
          className="bg-surface rounded-card divide-y border text-sm"
        >
          <div className="space-y-2 p-4">
            <p className="flex items-baseline justify-between gap-3">
              <span className="font-semibold">Managed generations</span>
              <span className="tabular-nums">
                {usage.used} of {usage.limit}
              </span>
            </p>
            <progress
              className="bg-border [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-border [&::-webkit-progress-value]:bg-primary block h-1.5 w-full appearance-none overflow-hidden rounded-full border-0"
              value={usage.used}
              max={usage.limit}
              aria-label="Managed generations used this month"
            />
            <p className="text-muted-foreground text-xs">Resets on {resets}.</p>
          </div>
          <div className="space-y-1 p-4">
            <p className="font-semibold">AI provider</p>
            <p>{ai.byok ? ai.provider : "Codo-managed"}</p>
            {ai.byok ? (
              <p className="text-muted-foreground text-xs">
                Your key, {ai.model}.
              </p>
            ) : null}
            <Link href="/app/providers" className={link}>
              {ai.byok ? "Change provider" : "Use your own key"}
            </Link>
          </div>
          <div className="space-y-1 p-4">
            <p className="font-semibold">{FREE_PLAN.name} plan</p>
            <p className="text-muted-foreground text-xs">
              Paid plans are not on sale yet.
            </p>
            <Link href="/app/billing" className={link}>
              Billing
            </Link>
          </div>
        </aside>
      </div>
    </PageContainer>
  );
}
