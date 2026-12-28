import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { Badge } from "@/components/ui/badge";
import { CodeViewer } from "@/features/generation/code-viewer";
import { getComponent } from "@/features/generation/queries";

export const metadata: Metadata = { title: "Component" };

function Facts({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <section className="border-t pt-3">
      <h2 className="font-sans text-sm">{title}</h2>
      <ul className="text-muted-foreground mt-1.5 space-y-1 text-sm">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

export default async function ComponentPage({
  params,
}: PageProps<"/app/components/[id]">) {
  const component = await getComponent((await params).id);
  const { spec } = component;

  return (
    <PageContainer>
      <Link
        href="/app/components"
        className="text-primary-text text-sm underline"
      >
        All components
      </Link>
      <PageHeader title={spec.name} description={spec.description} />
      <div className="flex flex-wrap gap-1.5">
        <Badge variant="outline">React</Badge>
        <Badge variant="outline">
          {component.language === "ts" ? "TypeScript" : "JavaScript"}
        </Badge>
        <Badge variant="outline">Tailwind CSS</Badge>
        {component.project ? (
          <Badge variant="soft">{component.project.name}</Badge>
        ) : null}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0">
          <CodeViewer files={component.files} />
        </div>
        <aside aria-label="About this component" className="space-y-4">
          <Facts title="Your request" items={[component.prompt]} />
          <Facts
            title="Dependencies"
            items={spec.dependencies.map(
              (d) => `${d.name} ${d.version} (${d.kind})`,
            )}
          />
          <Facts
            title="Properties and variants"
            items={[
              ...spec.props.map((p) => `${p.name}: ${p.type}`),
              ...spec.variants.map(
                (v) => `${v.name}: ${v.options.join(" | ")}`,
              ),
            ]}
          />
          <Facts
            title="States"
            items={spec.states.map((s) => `${s.name}: ${s.description}`)}
          />
          <Facts title="Interactions" items={spec.interactions} />
          <Facts
            title="Accessibility"
            items={[...spec.accessibility, ...spec.keyboard]}
          />
          <details className="border-t pt-3">
            <summary className="cursor-pointer text-sm font-semibold">
              Specification (version {spec.specVersion})
            </summary>
            <pre
              tabIndex={0}
              aria-label="Specification JSON"
              className="bg-surface mt-2 max-h-96 overflow-auto rounded-lg border p-3 font-mono text-xs"
            >
              {JSON.stringify(spec, null, 2)}
            </pre>
          </details>
        </aside>
      </div>
    </PageContainer>
  );
}
