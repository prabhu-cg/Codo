import { LinkButton } from "@/components/link-button";
import { Points, Section, PageIntro } from "@/components/marketing/section";
import { type Status, StatusBadge } from "@/components/marketing/status-badge";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata(
  "Features",
  "What Codo does today, what is being built and what is planned.",
  "/features",
);

const GROUPS: { title: string; items: [string, Status, string][] }[] = [
  {
    title: "Create",
    items: [
      [
        "Prompt generation",
        "available",
        "Describe a component in plain language.",
      ],
      [
        "Universal component specification",
        "available",
        "One framework-independent description of each component, from which code is produced.",
      ],
      [
        "Refinement",
        "available",
        "Ask for changes in words, or edit the code, without starting over.",
      ],
    ],
  },
  {
    title: "Choose your stack",
    items: [
      [
        "Framework selection",
        "available",
        "React, in TypeScript or JavaScript. Others only once their adapters are tested.",
      ],
      ["CSS framework selection", "available", "Tailwind CSS or Bootstrap."],
      [
        "Component library selection",
        "available",
        "Material UI or Chakra UI, chosen separately from the CSS framework.",
      ],
      [
        "Compatibility checks",
        "available",
        "Fixed rules say what combines, explain what doesn't and suggest what would.",
      ],
    ],
  },
  {
    title: "Shape and ship",
    items: [
      [
        "Live preview",
        "available",
        "Interact with the component at different screen widths.",
      ],
      [
        "Variants and states",
        "available",
        "Set properties and variants, and preview states, beside the component.",
      ],
      [
        "Export",
        "available",
        "Download a package with source, types, styles, dependencies, an example and documentation.",
      ],
      [
        "Projects",
        "available",
        "Create, search and organise projects in your account.",
      ],
    ],
  },
  {
    title: "AI and beyond",
    items: [
      [
        "Bring your own key",
        "available",
        "Use your own Groq account. OpenAI and Anthropic are not offered yet.",
      ],
      ["Managed AI", "available", "A monthly allowance with no setup."],
      [
        "Design-system integration",
        "planned",
        "Import tokens and components so output matches your system.",
      ],
    ],
  },
];

export default function FeaturesPage() {
  return (
    <>
      <PageIntro
        title="Features"
        description="Codo is in early development, so every feature here says where it stands."
      />
      {GROUPS.map((group, i) => (
        <Section
          key={group.title}
          title={group.title}
          tone={i % 2 ? "desk" : "paper"}
        >
          <Points
            items={group.items.map(([title, status, text]) => ({
              title,
              text,
              badge: <StatusBadge status={status} />,
            }))}
          />
        </Section>
      ))}
      <Section className="text-center">
        <LinkButton href="/signup" size="lg" prefetch={false}>
          Start building free
        </LinkButton>
      </Section>
    </>
  );
}
