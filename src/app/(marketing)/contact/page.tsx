import { Section, SectionHeading } from "@/components/marketing/section";
import { ContactForm } from "@/features/contact/contact-form";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata(
  "Contact",
  "Send the Codo team a message.",
  "/contact",
);

export default function ContactPage() {
  return (
    <Section desk>
      <SectionHeading
        as="h1"
        title="Contact"
        description="Questions, feedback or a data request."
      />
      <div className="bg-card rounded-card mx-auto max-w-md border p-6">
        <ContactForm />
      </div>
    </Section>
  );
}
