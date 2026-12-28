import { LinkButton } from "@/components/link-button";
import { Section, PageIntro } from "@/components/marketing/section";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata(
  "How it works",
  "The planned path from a prompt to exported component code.",
  "/how-it-works",
);

const STEPS = [
  ["Prompt", "You describe the component you need."],
  [
    "Requirement interpretation",
    "The request is turned into concrete requirements: content, behaviour and states.",
  ],
  [
    "Universal specification",
    "Those become a framework-independent specification of the component.",
  ],
  [
    "Compatibility validation",
    "Your chosen stack is checked against a registry of rules. AI does not decide this.",
  ],
  [
    "Technology adapter",
    "An adapter for your framework, CSS framework and library takes over.",
  ],
  ["Code generation", "The adapter produces the source code."],
  ["Validation", "The code is checked for compatibility and quality."],
  [
    "Preview",
    "The component runs in an isolated preview that you can interact with.",
  ],
  ["Export", "You take the code, dependencies and documentation."],
];

export default function HowItWorksPage() {
  return (
    <>
      <PageIntro
        title="How it works"
        description="The pipeline Codo is built around. Generation works today; preview, editing and packaged export are still in development."
      />
      <Section>
        <ol className="mx-auto max-w-3xl border-b">
          {STEPS.map(([title, text], i) => (
            <li
              key={title}
              className="grid grid-cols-[3rem_1fr] gap-4 border-t py-6 sm:grid-cols-[5rem_1fr]"
            >
              <span className="text-primary-text font-display text-3xl tabular-nums">
                {i + 1}
              </span>
              <div>
                <h2 className="text-foreground text-2xl">{title}</h2>
                <p className="text-muted-foreground mt-1">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>
      <Section className="text-center">
        <LinkButton href="/examples" size="lg">
          Explore components
        </LinkButton>
      </Section>
    </>
  );
}
