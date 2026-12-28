import type { Metadata } from "next";
import { CodoMark } from "@/components/branding/codo-logo";
import { LinkButton } from "@/components/link-button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="bg-surface flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
      <CodoMark className="size-14" />
      <h1 className="mt-6 text-3xl">Page not found</h1>
      <p className="text-muted-foreground mt-2 max-w-sm text-sm">
        It may have moved, or it never existed.
      </p>
      <LinkButton href="/" className="mt-6">
        Back to home
      </LinkButton>
    </main>
  );
}
