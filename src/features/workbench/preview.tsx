"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  type FrameMessage,
  frameMessageSchema,
  type RenderMessage,
} from "./protocol";

type Status = { kind: "loading" | "ok" } | { kind: "error"; message: string };

/**
 * The sandboxed frame. It never gets allow-same-origin: its origin is opaque,
 * so what runs inside cannot reach Codo. Messages are matched on the frame's
 * window and validated, and their text is only shown as text.
 */
export type AuditResult = Extract<FrameMessage, { type: "audit" }>;

export function Preview({
  stack,
  onAudit,
  onError,
  render,
  width,
  height,
  onEvent,
}: {
  /** "tailwind-none" and so on: which frame to load. */
  stack: string;
  onAudit?: (result: AuditResult) => void;
  onError?: (message: string) => void;
  render: Omit<RenderMessage, "type" | "id">;
  width: number;
  height: number;
  onEvent: (name: string, value: string) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "loading" });
  const [available, setAvailable] = useState(0);
  const sent = useRef(0);
  const answered = useRef(0);
  const report = useRef(onEvent);
  const checked = useRef({ onAudit, onError });

  useEffect(() => {
    report.current = onEvent;
    checked.current = { onAudit, onError };
  });

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      const parsed = frameMessageSchema.safeParse(event.data);
      if (!parsed.success) return;
      const message = parsed.data;
      if (message.type === "ready") return setReady(true);
      if (message.type === "event")
        return report.current(message.name, message.value);
      if (message.id !== sent.current) return;
      if (message.type === "audit") return checked.current.onAudit?.(message);
      if (message.type === "error") {
        answered.current = message.id;
        setStatus({ kind: "error", message: message.message });
        checked.current.onError?.(message.message);
      } else if (answered.current !== message.id) {
        // An error for the same render wins over "rendered".
        answered.current = message.id;
        setStatus({ kind: "ok" });
      }
    };
    window.addEventListener("message", receive);
    // Loaded only now: a server-rendered src could announce "ready" before
    // anything was listening.
    if (frame.current) frame.current.src = `/preview/${stack}.html`;
    return () => window.removeEventListener("message", receive);
  }, [stack]);

  const key = JSON.stringify(render);
  useEffect(() => {
    if (!ready) return;
    const id = ++sent.current;
    // "*" because the frame's origin is opaque; it holds no secrets.
    frame.current?.contentWindow?.postMessage(
      { ...JSON.parse(key), type: "render", id },
      "*",
    );
  }, [ready, key]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!sent.current || answered.current !== sent.current) {
        const message = "The preview didn't respond. Refresh it to try again.";
        setStatus({ kind: "error", message });
        checked.current.onError?.(message);
      }
    }, 10_000);
    return () => clearTimeout(timer);
  }, [ready, key]);

  const measure = useCallback((node: HTMLDivElement | null) => {
    stage.current = node;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) =>
      setAvailable(entry.contentRect.width),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const scale = available ? Math.min(1, available / width) : 1;

  return (
    <div className="space-y-2">
      <div ref={measure} className="bg-surface rounded-lg border p-3">
        <div
          className="relative mx-auto overflow-hidden"
          style={{ width: width * scale, height: height * scale }}
        >
          <iframe
            ref={frame}
            title="Component preview"
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
            className="bg-card origin-top-left border"
            style={{ width, height, transform: `scale(${scale})` }}
          />
          {status.kind === "loading" ? (
            <p
              role="status"
              className="bg-card text-muted-foreground absolute inset-0 flex items-center justify-center gap-2 text-sm"
            >
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Loading preview
            </p>
          ) : null}
        </div>
      </div>
      <p className="text-muted-foreground text-xs">
        {width} × {height}
        {scale < 1 ? `, shown at ${Math.round(scale * 100)}%` : ""}
      </p>
      {status.kind === "error" ? (
        <p
          role="alert"
          className="bg-destructive-soft text-destructive rounded-lg border px-3 py-2 font-mono text-xs break-words"
        >
          {status.message}
        </p>
      ) : null}
    </div>
  );
}
