import Link from "next/link";
import { LegalPage } from "@/components/marketing/legal-page";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata(
  "Privacy",
  "What Codo collects and why.",
  "/privacy",
);

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy" subtitle="Draft, pending legal review.">
      <section>
        <h2>What we collect</h2>
        <ul>
          <li>
            Account: your email address, display name and, if you sign in with
            Google, the basic profile Google shares.
          </li>
          <li>Optional onboarding answers, and the projects you create.</li>
          <li>
            Your country, worked out from your IP address, to show prices in
            rupees or pounds. We do not store it.
          </li>
          <li>
            Generation: your prompts and the components generated from them, and
            for each attempt the provider, model, token counts, estimated cost,
            duration and whether it succeeded.
          </li>
          <li>
            If you connect your own AI provider: your API key, encrypted, and
            its last four characters. You can delete it at any time on the
            Providers page.
          </li>
          <li>Contact form: your name, email address and message.</li>
          <li>
            Abuse protection: a short-lived, hashed form of your IP address when
            you send the contact form.
          </li>
        </ul>
      </section>
      <section>
        <h2>Who processes it</h2>
        <p>
          Supabase (database and sign-in), Vercel (hosting), Groq (the AI that
          reads your prompts), Resend (contact email) and Google (only if you
          choose Google sign-in). If you connect your own provider and make it
          the default, your prompts go to that provider under your account and
          its terms. Leave secrets and personal data out of prompts.
        </p>
      </section>
      <section>
        <h2>Cookies and storage</h2>
        <p>
          Cookies keep you signed in. Your light or dark choice is stored in
          your browser. There is no advertising or analytics tracking.
        </p>
      </section>
      <section>
        <h2>Your choices</h2>
        <p>
          To get a copy of your data or delete your account,{" "}
          <Link href="/contact">contact us</Link>.
        </p>
      </section>
    </LegalPage>
  );
}
