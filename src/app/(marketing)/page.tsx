import type { Metadata } from "next";
import { LinkButton } from "@/components/link-button";
import { DemoWorkbench } from "@/components/marketing/demo-workbench";
import { JsonLd } from "@/components/marketing/json-ld";
import { PlanGrid } from "@/components/marketing/plan-grid";
import {
  Points,
  Section,
  SectionHeading,
} from "@/components/marketing/section";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { EXAMPLES } from "@/features/examples/data";
import { ExampleCard } from "@/features/examples/example-card";
import { clientEnv } from "@/lib/env/client";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const FAQ = [
  [
    "Can I generate components today?",
    "Yes, as an early version: React components in TypeScript or JavaScript, styled with Tailwind CSS. Simple components work best, and there is no live preview yet.",
  ],
  [
    "Is Codo a website builder?",
    "No. Codo focuses on single, reusable components that go into projects you already have.",
  ],
  [
    "Which technologies will it support?",
    "React first, in TypeScript or JavaScript, with Tailwind CSS or Bootstrap, and Material UI or Chakra UI. Other frameworks are not promised until they are built and tested.",
  ],
  [
    "What is the difference between managed AI and my own key?",
    "Managed AI uses Codo's provider and counts against your monthly allowance. With your own key you pay the provider directly and use none of that allowance.",
  ],
];

export default function HomePage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Codo",
          url: clientEnv.NEXT_PUBLIC_APP_URL,
        }}
      />
      <Section desk className="text-center">
        <h1 className="mx-auto max-w-3xl text-5xl leading-none sm:text-7xl">
          Build components.{" "}
          <span className="text-primary-text inline-block">Your way.</span>
        </h1>
        <p className="text-muted-foreground mx-auto mt-6 max-w-2xl text-lg">
          Turn prompts into reusable UI components. Choose your technology
          stack, customise every detail and export code that&rsquo;s ready to
          work in your project.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <LinkButton href="/signup" size="lg" prefetch={false}>
            Start building free
          </LinkButton>
          <LinkButton href="/examples" size="lg" variant="outline">
            Explore components
          </LinkButton>
        </div>
        <p className="text-muted-foreground mt-4 text-sm">
          Early version: React and Tailwind CSS today. Live preview is not
          available yet.
        </p>
        <div className="mx-auto mt-12 max-w-4xl">
          <DemoWorkbench />
        </div>
      </Section>

      <Section>
        <SectionHeading
          title="Generated code is only the start"
          description="A snippet from a chat window still has to be checked, configured and made to fit."
        />
        <Points
          columns={2}
          items={[
            {
              title: "The problem",
              text: "One-off code arrives with unknown dependencies, one fixed look, no states and no documentation, so it is rewritten before it is reused.",
            },
            {
              title: "What Codo is for",
              text: "A component you can preview, configure, refine, check and export with the dependencies and notes it needs.",
            },
          ]}
        />
      </Section>

      <Section desk>
        <SectionHeading eyebrow="How it works" title="From prompt to export" />
        <Points
          items={[
            {
              title: "1. Describe it",
              text: "Say what the component should do in plain language.",
            },
            {
              title: "2. Choose your stack and adjust",
              text: "Pick technologies, then change properties, variants and states against an interactive preview.",
            },
            {
              title: "3. Export the code",
              text: "Take the code, its dependencies and documentation into your project.",
            },
          ]}
        />
        <p className="mt-8 text-center">
          <LinkButton href="/how-it-works" variant="outline">
            See each step
          </LinkButton>
        </p>
      </Section>

      <Section>
        <SectionHeading
          eyebrow="Technology choices"
          title="Your stack, chosen on purpose"
          description="A CSS framework controls styling and layout. A component library provides ready-made parts with behaviour. You choose each separately."
        />
        <Points
          items={[
            { title: "Framework", text: "React, in TypeScript or JavaScript." },
            { title: "CSS framework", text: "Tailwind CSS or Bootstrap." },
            {
              title: "Component library",
              text: "Material UI or Chakra UI. Combinations are checked by fixed rules, not guessed by AI.",
            },
          ]}
        />
      </Section>

      <Section desk>
        <SectionHeading
          eyebrow="Reusable components"
          title="Built to be used again"
        />
        <Points
          items={[
            {
              title: "Properties",
              text: "Change content and behaviour without editing the source.",
            },
            {
              title: "Variants and states",
              text: "Loading, disabled, empty and error, not only the happy path.",
            },
            {
              title: "Code export",
              text: "Readable code with dependencies and usage notes.",
            },
          ]}
        />
      </Section>

      <Section>
        <SectionHeading
          eyebrow="AI your way"
          title="Managed AI, or your own key"
        />
        <Points
          columns={2}
          items={[
            {
              title: "Codo-managed AI",
              text: "No setup. Each plan includes a monthly number of generations; none is unlimited.",
            },
            {
              title: "Bring your own key (BYOK)",
              text: "Connect a supported provider, pay them directly and use no Codo credits. Keys are encrypted on the server and never sent back to the browser.",
            },
          ]}
        />
      </Section>

      <Section desk>
        <SectionHeading
          eyebrow="Component gallery"
          title="Try a few by hand"
          description="Hand-built demonstrations of the kinds of component Codo is designed to make."
        />
        <div className="grid gap-4 text-left sm:grid-cols-2 lg:grid-cols-3">
          {EXAMPLES.slice(2, 5).map((example) => (
            <ExampleCard key={example.slug} example={example} />
          ))}
        </div>
        <p className="mt-8 text-center">
          <LinkButton href="/examples" variant="outline">
            See all examples
          </LinkButton>
        </p>
      </Section>

      <Section>
        <SectionHeading title="Who it is for" />
        <Points
          items={[
            {
              title: "Designers",
              text: "UX, UI and product designers who want working components, not only pictures.",
            },
            {
              title: "Developers",
              text: "Frontend and independent developers who want a solid start in their own stack.",
            },
            {
              title: "Teams and agencies",
              text: "Design-system teams, agencies, freelancers and small product teams who reuse work across projects.",
            },
          ]}
        />
      </Section>

      <Section desk>
        <SectionHeading
          eyebrow="Pricing preview"
          title="Planned plans"
          description="Prices and limits may change before launch. Paid plans are not on sale yet."
        />
        <PlanGrid />
        <p className="mt-8 text-center">
          <LinkButton href="/pricing" variant="outline">
            Compare plans
          </LinkButton>
        </p>
      </Section>

      <Section>
        <SectionHeading title="Questions" />
        <Accordion className="mx-auto max-w-2xl">
          {FAQ.map(([question, answer]) => (
            <AccordionItem key={question} value={question}>
              <AccordionTrigger>{question}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                {answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Section>

      <Section desk className="text-center">
        <SectionHeading
          title="Start with a project"
          description="Create a free account and be ready when generation arrives."
        />
        <LinkButton href="/signup" size="lg" prefetch={false}>
          Start building free
        </LinkButton>
      </Section>
    </>
  );
}
