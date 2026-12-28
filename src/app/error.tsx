"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
      <h1 className="text-3xl">Something went wrong</h1>
      <p className="text-muted-foreground mt-2 max-w-sm text-sm">
        Try again. If it keeps happening, come back in a few minutes.
      </p>
      {error.digest ? (
        <p className="text-muted-foreground mt-2 text-xs">
          Reference: {error.digest}
        </p>
      ) : null}
      <Button className="mt-6" onClick={() => retry()}>
        Try again
      </Button>
    </main>
  );
}
