import { PageIntro, Section } from "@/components/marketing/section";
import { Gallery } from "@/features/examples/gallery";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata(
  "Component examples",
  "Interactive, hand-built UI component demonstrations: buttons, cards, forms, tables, dialogs and more.",
  "/examples",
);

export default function ExamplesPage() {
  return (
    <>
      <PageIntro
        title="Component examples"
        description="Try them here without an account. They are hand-built demonstrations, not AI output."
      />
      <Section>
        <h2 className="sr-only">Gallery</h2>
        <Gallery />
      </Section>
    </>
  );
}
