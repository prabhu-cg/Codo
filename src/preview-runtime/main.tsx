/*
 * Runs inside the sandboxed preview frame, an opaque origin with no access to
 * Codo's cookies, storage or pages, and no network. It receives code and prop
 * values from the workbench and reports back what happened.
 */
import "@tailwindcss/browser";
import * as React from "react";
import { createRoot } from "react-dom/client";
import * as jsxRuntime from "react/jsx-runtime";
import type {
  FrameMessage,
  RenderMessage,
} from "@/features/workbench/protocol";
import { compileComponent, forcedClasses } from "./compile";

const modules = { react: React, "react/jsx-runtime": jsxRuntime };
const post = (message: FrameMessage) => window.parent.postMessage(message, "*");
const describe = (error: unknown) =>
  (error instanceof Error ? error.message : String(error)).slice(0, 500);

const container = document.getElementById("root")!;
const root = createRoot(container, {
  onUncaughtError: (error) =>
    post({ type: "error", id: current?.id ?? 0, message: describe(error) }),
});

let current: RenderMessage | null = null;
let compiled: { code: string; component: React.ElementType } | null = null;

class Boundary extends React.Component<
  { id: number; children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    post({ type: "error", id: this.props.id, message: describe(error) });
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Rendered({ id }: { id: number }) {
  React.useEffect(() => {
    applyForced();
    post({ type: "rendered", id, height: document.body.scrollHeight });
  });
  return null;
}

/** Hover, focus, active and disabled, applied to whatever is on screen. */
function applyForced() {
  const force = current?.force;
  if (!force) return;
  for (const element of container.querySelectorAll("*")) {
    if (force === "disabled") {
      if (
        element.matches("button, input, textarea, select") &&
        !element.hasAttribute("disabled")
      )
        element.setAttribute("disabled", "");
      continue;
    }
    for (const name of forcedClasses([...element.classList], force))
      if (!element.classList.contains(name)) element.classList.add(name);
  }
}

// React rewrites className on re-render, so the forced state is re-applied.
new MutationObserver(applyForced).observe(container, {
  subtree: true,
  childList: true,
  attributes: true,
  attributeFilter: ["class", "disabled"],
});

let mounted = 0;

function render(message: RenderMessage) {
  // A forced state leaves marks behind, so changing it starts clean.
  if (current && current.force !== message.force) mounted++;
  current = message;
  document.documentElement.classList.toggle("dark", message.theme === "dark");
  try {
    if (compiled?.code !== message.code) {
      compiled = {
        code: message.code,
        component: compileComponent(message.code, modules) as React.ElementType,
      };
      mounted++;
    }
    const props: Record<string, unknown> = { ...message.props };
    for (const name of message.events)
      props[name] = (value: unknown) =>
        post({ type: "event", name, value: String(value).slice(0, 200) });
    const Component = compiled.component;
    root.render(
      <Boundary key={mounted} id={message.id}>
        <Component {...props} />
        <Rendered id={message.id} />
      </Boundary>,
    );
  } catch (error) {
    compiled = null;
    root.render(null);
    post({ type: "error", id: message.id, message: describe(error) });
  }
}

window.addEventListener("message", (event) => {
  if (event.source !== window.parent) return;
  if (event.data?.type === "render") render(event.data as RenderMessage);
});
window.addEventListener("error", (event) =>
  post({ type: "error", id: current?.id ?? 0, message: describe(event.error) }),
);
window.addEventListener("unhandledrejection", (event) =>
  post({
    type: "error",
    id: current?.id ?? 0,
    message: describe(event.reason),
  }),
);
// Links would navigate the preview away; report them instead.
document.addEventListener("click", (event) => {
  const link = (event.target as Element).closest?.("a[href]");
  if (!link) return;
  event.preventDefault();
  post({ type: "event", name: "link", value: link.getAttribute("href")! });
});

post({ type: "ready" });
