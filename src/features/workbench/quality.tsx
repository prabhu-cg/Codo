"use client";

import { useEffect, useRef, useState } from "react";
import { Check as Passed, Loader2, Minus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Tokens } from "@/features/generation/adapters/types";
import { type Check, isProductionReady } from "@/features/validation/report";
import { checkComponent } from "./actions";
import { type AuditResult, Preview } from "./preview";

export type Checked = { code: string; checks: Check[] };

const ICON = { passed: Passed, failed: X, skipped: Minus };

const browserChecks = (problem: string, audit?: AuditResult): Check[] => [
  {
    id: "renders",
    label: "Renders",
    status: problem ? "failed" : "passed",
    detail: problem,
  },
  {
    id: "accessibility",
    label: "Accessibility (axe, WCAG A and AA, light and dark)",
    status: !audit ? "skipped" : audit.violations.length ? "failed" : "passed",
    detail: audit?.violations.map((v) => v.help).join("; ") ?? "",
  },
  {
    id: "responsive",
    label: "Fits a 390px screen",
    status: !audit ? "skipped" : audit.overflow > 1 ? "failed" : "passed",
    detail:
      audit && audit.overflow > 1
        ? `Scrolls sideways by ${Math.round(audit.overflow)}px`
        : "",
  },
];

export function Quality({
  componentId,
  code,
  stack,
  tokens,
  events,
  result,
  onResult,
}: {
  componentId: string;
  code: string;
  stack: string;
  tokens: Tokens;
  events: string[];
  result: Checked | null;
  onResult: (result: Checked) => void;
}) {
  // The code being checked and the server's half, while the preview runs.
  const [running, setRunning] = useState<{
    code: string;
    server: Check[] | null;
  } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const latest = useRef(running);
  useEffect(() => {
    latest.current = running;
  });

  function finish(browser: Check[]) {
    const run = latest.current;
    if (!run?.server) return;
    latest.current = null;
    onResult({ code: run.code, checks: [...run.server, ...browser] });
    setRunning(null);
  }

  async function start() {
    setProblem(null);
    setRunning({ code, server: null });
    const reply = await checkComponent(componentId, code).catch(() => ({
      success: false as const,
      error: "The connection was lost. Try again.",
    }));
    if (!reply.success) {
      setRunning(null);
      return setProblem(reply.error);
    }
    setRunning({ code, server: reply.checks });
  }

  const waiting = !!running?.server;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(
      () => finish(browserChecks("The preview didn't finish in time.")),
      25_000,
    );
    return () => clearTimeout(timer);
    // finish reads the latest run through a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting]);

  const stale = result && result.code !== code;
  const ready = result && !stale && isProductionReady(result.checks);

  return (
    <section className="bg-card rounded-card space-y-3 border p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto font-sans text-sm">Quality checks</h2>
        {ready ? <Badge variant="soft">Production-ready</Badge> : null}
      </div>
      <Button size="xs" variant="outline" disabled={!!running} onClick={start}>
        {running ? (
          <>
            <Loader2 className="animate-spin" aria-hidden /> Checking
          </>
        ) : (
          "Run checks"
        )}
      </Button>
      {running?.server ? (
        <Preview
          stack={stack}
          width={390}
          height={640}
          onEvent={() => {}}
          onAudit={(audit) => finish(browserChecks("", audit))}
          onError={(message) => finish(browserChecks(message))}
          render={{
            code: running.code,
            props: {},
            events,
            force: null,
            theme: "light",
            tokens,
            audit: true,
          }}
        />
      ) : null}
      {problem ? (
        <p role="alert" className="text-destructive text-xs">
          {problem}
        </p>
      ) : null}
      {result && !running ? (
        <div role="status" className="space-y-2">
          <p className="text-xs">
            {stale
              ? "The code has changed since these checks. Run them again."
              : ready
                ? "All checks passed."
                : "Not production-ready yet."}
          </p>
          <ul className="space-y-1.5">
            {result.checks.map((check) => {
              const Icon = ICON[check.status];
              return (
                <li key={check.id} className="flex gap-2 text-xs">
                  <Icon
                    className={
                      check.status === "failed"
                        ? "text-destructive mt-0.5 size-3.5 shrink-0"
                        : "mt-0.5 size-3.5 shrink-0"
                    }
                    aria-hidden
                  />
                  <span className="min-w-0 break-words">
                    {check.label}: {check.status}
                    {check.detail ? (
                      <span className="text-muted-foreground block">
                        {check.detail}
                      </span>
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
