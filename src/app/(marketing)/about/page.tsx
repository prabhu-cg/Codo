import Link from "next/link";
import { LegalPage } from "@/components/marketing/legal-page";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata(
  "About",
  "Why Codo is being built.",
  "/about",
);

export default function AboutPage() {
  return (
    <LegalPage title="About Codo" subtitle="Build components. Your way.">
      <section>
        <h2>What it is</h2>
        <p>
          Codo turns a description into a reusable, configurable component that
          you can copy into your own project.
        </p>
      </section>
      <section>
        <h2>What it is not</h2>
        <p>
          It is not a website builder or an application builder. It does one
          thing: individual components that fit into existing work.
        </p>
      </section>
      <section>
        <h2>Where it stands</h2>
        <p>
          Early development. You can generate React components today; preview,
          editing and billing are still being built.{" "}
          <Link href="/features">See feature status</Link> or{" "}
          <Link href="/contact">get in touch</Link>.
        </p>
      </section>
    </LegalPage>
  );
}
