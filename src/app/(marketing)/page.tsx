import type { Metadata } from "next";
import { LinkButton } from "@/components/link-button";
import { JsonLd } from "@/components/marketing/json-ld";
import { PlanGrid } from "@/components/marketing/plan-grid";
import { Points, Section, WRAP } from "@/components/marketing/section";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { EXAMPLES } from "@/features/examples/data";
import { ExampleCard } from "@/features/examples/example-card";
import { Bench } from "@/features/showcase/bench";
import { clientEnv } from "@/lib/env/client";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const FAQ = [
  [
    "Can I generate components today?",
    "Yes, as an early version: React components in TypeScript or JavaScript, with Tailwind CSS, Bootstrap, Material UI or Chakra UI. Simple components work best.",
  ],
  [
    "Is Codo a website builder?",
    "No. Codo focuses on single, reusable components that go into projects you already have.",
  ],
  [
    "Which technologies does it support?",
    "React, in TypeScript or JavaScript, with Tailwind CSS or Bootstrap, or Material UI or Chakra UI. Tailwind CSS also works together with Material UI. Other frameworks are not promised until they are built and tested.",
  ],
  [
    "What is the difference between managed AI and my own key?",
    "Managed AI uses Codo's provider and counts against your monthly allowance. With your own key you pay the provider directly and use none of that allowance.",
  ],
];

/** A real run, shown stage by stage. */
const STAGES = [
  {
    title: "You describe it",
    text: "One component, in plain words.",
    sample:
      "Create a responsive pricing card with three tiers, a highlighted recommended plan, monthly and annual billing and accessible interactions.",
  },
  {
    title: "AI writes a specification",
    text: "Properties, states, structure and behaviour. No code yet.",
    sample:
      '"states": [{\n  "name": "billing",\n  "type": "string",\n  "initialJson": "\\"monthly\\""\n}]',
  },
  {
    title: "Codo checks it",
    text: "Fixed rules, not guesses.",
    sample:
      "Every reference resolves\nEvery control has a name\nNo script URLs\nImports are declared",
  },
  {
    title: "Adapters write the code",
    text: "The same specification always gives the same code.",
    sample: 'const [billing, setBilling] =\n  useState<string>("monthly");',
  },
];

const STACK = [
  [
    "Framework",
    "React, in TypeScript or JavaScript",
    "Other frameworks arrive only once their adapters are tested.",
  ],
  [
    "CSS framework",
    "Tailwind CSS or Bootstrap",
    "Bootstrap is used on its own: its global styles would change a component library's parts.",
  ],
  [
    "Component library",
    "Material UI, Chakra UI, or plain semantic HTML",
    "Material UI can be paired with Tailwind CSS, with Tailwind laying out and Material UI styling.",
  ],
];

const AUDIENCE = [
  [
    "Designers",
    "UX, UI and product designers who want working components, not only pictures.",
  ],
  [
    "Developers",
    "Frontend and independent developers who want a solid start in their own stack.",
  ],
  [
    "Teams and agencies",
    "Design-system teams, agencies, freelancers and small product teams who reuse work across projects.",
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

      <div className="band-desk border-b">
        <div className={cn(WRAP, "pt-12 pb-16 text-center sm:pt-16")}>
          <h1 className="text-5xl leading-none text-balance sm:text-7xl">
            Build components.{" "}
            <span className="text-primary-text inline-block">Your way.</span>
          </h1>
          <p className="text-muted-foreground mx-auto mt-5 mb-8 max-w-xl text-lg text-pretty">
            Describe a component and get working React code, in your stack, that
            you can copy into your project.
          </p>
          <Bench />
        </div>
      </div>

      <Section tone="ink">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="max-w-xl text-4xl leading-tight text-balance sm:text-5xl">
            Generated code is only the start
          </h2>
          <p className="text-muted-foreground max-w-sm text-pretty">
            A snippet from a chat window still has to be checked, configured and
            made to fit. So Codo never lets AI write the code directly.
          </p>
        </div>
        <ol className="mt-12 grid gap-px sm:grid-cols-2 lg:grid-cols-4">
          {STAGES.map((stage, i) => (
            <li
              key={stage.title}
              className="flex flex-col border-t py-5 sm:pr-6"
            >
              <h3 className="font-sans text-base font-semibold">
                <span className="text-primary-text mr-2 tabular-nums">
                  {i + 1}.
                </span>
                {stage.title}
              </h3>
              <p className="text-muted-foreground mt-1 mb-4 text-sm">
                {stage.text}
              </p>
              <pre className="bg-card mt-auto min-h-32 rounded-xl p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap">
                {stage.sample}
              </pre>
            </li>
          ))}
        </ol>
        <p className="mt-8">
          <LinkButton href="/how-it-works" variant="outline">
            See each step
          </LinkButton>
        </p>
      </Section>

      <Section
        title="Your stack, chosen on purpose"
        description="A CSS framework controls styling and layout. A component library provides ready-made parts with behaviour. You choose each separately."
      >
        <ul className="border-b">
          {STACK.map(([choice, today, note]) => (
            <li
              key={choice}
              className="grid gap-3 border-t py-5 sm:grid-cols-[11rem_1fr_1fr] sm:gap-6"
            >
              <h3 className="text-foreground font-semibold">{choice}</h3>
              <p className="text-foreground">{today}</p>
              <p className="text-muted-foreground">{note}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="desk" title="Built to be used again">
        <Points
          items={[
            {
              title: "Properties and variants",
              text: "Content and behaviour are props with defaults, so you change them without rewriting the component.",
            },
            {
              title: "Code you can read",
              text: "Plain React with dependencies and usage notes alongside.",
            },
            {
              title: "Codo-managed AI",
              text: "No setup. Each plan includes a monthly number of generations; none is unlimited.",
            },
            {
              title: "Your own key",
              text: "Connect your Groq account and pay Groq directly. Your key is encrypted on the server. OpenAI and Anthropic are coming soon.",
            },
          ]}
        />
      </Section>

      <Section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl sm:text-4xl">Try a few by hand</h2>
            <p className="text-muted-foreground mt-2 max-w-md">
              Hand-built demonstrations of the kinds of component Codo is
              designed to make.
            </p>
          </div>
          <LinkButton href="/examples" variant="outline">
            See all examples
          </LinkButton>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {EXAMPLES.slice(2, 5).map((example) => (
            <ExampleCard key={example.slug} example={example} />
          ))}
        </div>
      </Section>

      <Section tone="desk">
        <h2 className="sr-only">Who it is for</h2>
        <ul>
          {AUDIENCE.map(([who, text]) => (
            <li
              key={who}
              className="grid items-baseline gap-2 border-t py-6 first:border-t-0 lg:grid-cols-2 lg:gap-16"
            >
              <h3 className="font-display text-4xl sm:text-5xl">{who}</h3>
              <p className="text-muted-foreground max-w-md">{text}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl sm:text-4xl">Planned plans</h2>
            <p className="text-muted-foreground mt-2">
              Prices and limits may change. Paid plans are not on sale yet.
            </p>
          </div>
          <LinkButton href="/pricing" variant="outline">
            Compare plans
          </LinkButton>
        </div>
        <div className="mt-10">
          <PlanGrid />
        </div>
      </Section>

      <Section title="Questions">
        <Accordion>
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

      <Section tone="amber">
        <div className="flex flex-col items-start gap-8 lg:flex-row lg:items-end lg:justify-between">
          <h2 className="max-w-2xl text-5xl leading-none text-balance sm:text-6xl">
            Describe your first component
          </h2>
          <LinkButton
            href="/signup"
            size="lg"
            prefetch={false}
            className="bg-foreground hover:bg-foreground/85 shrink-0 text-white"
          >
            Start building free
          </LinkButton>
        </div>
      </Section>
    </>
  );
}
