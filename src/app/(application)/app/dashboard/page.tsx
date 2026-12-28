import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/empty-state";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { LinkButton } from "@/components/link-button";
import { getUsage } from "@/features/generation/queries";
import { getProfile } from "@/features/profile/queries";
import { getActiveAI } from "@/features/providers/queries";
import { listProjects } from "@/features/projects/queries";
import { FREE_PLAN } from "@/lib/plans";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const profile = await getProfile();
  if (!profile.onboardedAt) redirect("/app/onboarding");
  const [recent, usage, ai] = await Promise.all([
    listProjects({ take: 5 }),
    getUsage(),
    getActiveAI(),
  ]);

  const summary = [
    {
      label: "Plan",
      value: FREE_PLAN.name,
      note: "Paid plans are not on sale yet.",
      href: "/app/billing",
    },
    {
      label: "Managed generations used",
      value: `${usage.used} of ${usage.limit}`,
      note: "Resets at the start of each month (UTC).",
      href: "/app/billing",
    },
    {
      label: "AI provider",
      value: ai.byok ? ai.provider : "Codo-managed",
      note: ai.byok
        ? `Your key, ${ai.model}.`
        : "Connect your own key to use your provider.",
      href: "/app/providers",
    },
  ];

  return (
    <PageContainer>
      <PageHeader title={`Welcome, ${profile.displayName}`} />
      <div className="grid gap-4 md:grid-cols-3">
        {summary.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="bg-card hover:bg-surface rounded-card border p-5"
          >
            <p className="text-muted-foreground text-xs font-semibold">
              {item.label}
            </p>
            <p className="text-foreground mt-1 text-xl font-semibold">
              {item.value}
            </p>
            <p className="text-muted-foreground mt-1 text-sm">{item.note}</p>
          </Link>
        ))}
      </div>
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl">Recent projects</h2>
          <LinkButton href="/app/projects" variant="outline" size="sm">
            All projects
          </LinkButton>
        </div>
        {recent.length ? (
          <ul className="bg-card rounded-card divide-y border">
            {recent.map((project) => (
              <li key={project.id}>
                <Link
                  href={`/app/projects/${project.id}`}
                  className="hover:bg-surface text-foreground block truncate px-5 py-3 text-sm font-semibold"
                >
                  {project.name}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No projects yet"
            description="Projects group the components you make."
            action={
              <LinkButton href="/app/projects" variant="outline">
                Create a project
              </LinkButton>
            }
          />
        )}
      </section>
    </PageContainer>
  );
}
