import Link from "next/link";
import { LegalPage } from "@/components/marketing/legal-page";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata(
  "Terms",
  "The terms for using Codo during early development.",
  "/terms",
);

export default function TermsPage() {
  return (
    <LegalPage title="Terms" subtitle="Draft, pending legal review.">
      <section>
        <h2>Early development</h2>
        <p>
          Codo is unfinished and provided as is. Features may change or be
          removed, and you should keep your own copy of anything important.
        </p>
      </section>
      <section>
        <h2>Your account</h2>
        <p>
          Keep your sign-in details safe. You are responsible for what is done
          with your account.
        </p>
      </section>
      <section>
        <h2>Acceptable use</h2>
        <p>
          Do not break the law, attack the service, get around its limits or
          access another person&rsquo;s data.
        </p>
      </section>
      <section>
        <h2>Your content and ending use</h2>
        <p>
          Your content stays yours. We may suspend accounts that break these
          terms. You can ask us to delete your account through the{" "}
          <Link href="/contact">contact page</Link>.
        </p>
      </section>
    </LegalPage>
  );
}
