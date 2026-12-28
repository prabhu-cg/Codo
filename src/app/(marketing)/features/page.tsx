import { LinkButton } from "@/components/link-button";
import {
  Points,
  Section,
  SectionHeading,
} from "@/components/marketing/section";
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
        "building",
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
      [
        "CSS framework selection",
        "building",
        "Tailwind CSS works today. Bootstrap is in development.",
      ],
      [
        "Component library selection",
        "building",
        "Material UI or Chakra UI, chosen separately from the CSS framework.",
      ],
      [
        "Compatibility checks",
        "building",
        "Versions, dependencies and style conflicts are checked by fixed rules.",
      ],
    ],
  },
  {
    title: "Shape and ship",
    items: [
      [
        "Live preview",
        "building",
        "Interact with the component at different screen widths.",
      ],
      [
        "Variants and states",
        "building",
        "Generated components include them. Editing them in Codo is in development.",
      ],
      [
        "Export",
        "building",
        "Copy code and dependency notes today. Packaged downloads are in development.",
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
      ["Bring your own key", "building", "Use your own provider account."],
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
      {GROUPS.map((group, i) => (
        <Section key={group.title} desk={i % 2 === 0}>
          {i === 0 ? (
            <SectionHeading
              as="h1"
              title="Features"
              description="Codo is in early development, so every feature here says where it stands."
            />
          ) : null}
          <h2 className="mb-6 text-2xl">{group.title}</h2>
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
