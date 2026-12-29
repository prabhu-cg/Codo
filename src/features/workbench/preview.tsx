"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  type FrameMessage,
  frameMessageSchema,
  type RenderMessage,
} from "./protocol";

const ZOOMS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];

/** The frame's body padding, top and bottom. */
const PADDING = 48;
const MIN_HEIGHT = 200;
const MAX_HEIGHT = 4000;

/*
 * Content sized from the frame (screen heights) or laid over it (fixed layers,
 * dialogs) can't also set the frame's height.
 */
const NEEDS_SCREEN =
  /\b(?:h|min-h)-screen\b|\d[sdl]?vh\b|\bfixed\b|Dialog|Modal|Drawer/;

/**
 * The frame's size in its own pixels, and the scale it is shown at.
 *
 * Zoom only magnifies, so the size stays the same at every level. Full width
 * (`width` 0) is as wide as the space and as tall as its content.
 */
export function frameSize({
  width,
  height,
  available,
  content,
  zoom,
  code,
}: {
  width: number;
  height: number;
  available: number;
  /** The component's own height; 0 until the frame says. */
  content: number;
  /** Null is automatic: 100% at full width, otherwise fit. */
  zoom: number | null;
  code: string;
}) {
  if (width) {
    const fit = available ? Math.min(1, available / width) : 1;
    return { width, height, scale: zoom ?? fit };
  }
  const scale = zoom ?? 1;
  const follows = content > 0 && !NEEDS_SCREEN.test(code);
  return {
    width: Math.floor(available || 800),
    height: follows
      ? Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, content + PADDING))
      : height,
    scale,
  };
}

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
  controls = false,
}: {
  /** "tailwind-none" and so on: which frame to load. */
  stack: string;
  onAudit?: (result: AuditResult) => void;
  onError?: (message: string) => void;
  render: Omit<RenderMessage, "type" | "id">;
  /** 0 fills the space there is, as tall as the component. */
  width: number;
  height: number;
  /** Show the size and zoom bar. */
  controls?: boolean;
  onEvent: (name: string, value: string) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "loading" });
  const [available, setAvailable] = useState(0);
  const [content, setContent] = useState(0);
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
      if (message.type === "resize") return setContent(message.height);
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
  // A zoom belongs to the viewport it was chosen for.
  const [chosen, setChosen] = useState<{ width: number; zoom: number } | null>(
    null,
  );
  const zoom = chosen?.width === width ? chosen.zoom : null;
  const size = frameSize({
    width,
    height,
    available,
    content,
    zoom,
    code: render.code,
  });
  const { scale } = size;
  const step = (direction: 1 | -1) => {
    const next =
      direction === 1
        ? ZOOMS.find((z) => z > scale + 0.001)
        : [...ZOOMS].reverse().find((z) => z < scale - 0.001);
    if (next) setChosen({ width, zoom: next });
  };

  return (
    <div className="min-w-0 space-y-2">
      <div className="bg-surface rounded-card overflow-hidden border">
        {/* Scrolls once past the space; reachable by keyboard to do so. The
            gutter is kept so a scrollbar never changes the width measured. */}
        <div
          ref={measure}
          tabIndex={0}
          role="region"
          aria-label="Preview area"
          className="max-h-[75vh] [scrollbar-gutter:stable] overflow-auto p-3"
        >
          <div
            className="ring-border relative mx-auto overflow-hidden ring-1"
            style={{
              width: size.width * scale,
              height: size.height * scale,
            }}
          >
            <iframe
              ref={frame}
              title="Component preview"
              sandbox="allow-scripts"
              referrerPolicy="no-referrer"
              className="bg-card block origin-top-left"
              style={{
                width: size.width,
                height: size.height,
                transform: `scale(${scale})`,
              }}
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
        {controls ? (
          <div className="bg-card flex flex-wrap items-center justify-between gap-2 border-t py-1 pr-1 pl-3">
            <p className="text-muted-foreground text-xs tabular-nums">
              {size.width} × {size.height}
            </p>
            <div
              role="group"
              aria-label="Zoom"
              className="flex items-center gap-1"
            >
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Zoom out"
                disabled={scale <= ZOOMS[0]}
                onClick={() => step(-1)}
              >
                <Minus aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-14 tabular-nums"
                title={width ? "Show at 100%" : "Reset zoom"}
                onClick={() => setChosen({ width, zoom: 1 })}
              >
                {Math.round(scale * 100)}%
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Zoom in"
                disabled={scale >= ZOOMS[ZOOMS.length - 1]}
                onClick={() => step(1)}
              >
                <Plus aria-hidden="true" />
              </Button>
              {/* Full width always fits. */}
              {width ? (
                <Button
                  type="button"
                  variant={zoom === null ? "secondary" : "ghost"}
                  size="sm"
                  aria-pressed={zoom === null}
                  onClick={() => setChosen(null)}
                >
                  Fit
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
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
