import { PageIntro, Section } from "@/components/marketing/section";
import { ContactForm } from "@/features/contact/contact-form";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata(
  "Contact",
  "Send the Codo team a message.",
  "/contact",
);

export default function ContactPage() {
  return (
    <>
      <PageIntro
        centered
        title="Contact"
        description="Questions, feedback or a data request."
      />
      <Section>
        <div className="bg-card rounded-card mx-auto max-w-xl border p-6 sm:p-8">
          <ContactForm />
        </div>
      </Section>
    </>
  );
}
