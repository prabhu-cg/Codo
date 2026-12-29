/*
 * Runs inside the sandboxed preview frame, an opaque origin with no access to
 * Codo's cookies, storage or pages, and no network. It receives code and prop
 * values from the workbench and reports back what happened.
 */
import * as React from "react";
import { createRoot } from "react-dom/client";
import * as jsxRuntime from "react/jsx-runtime";
import type { Tokens } from "@/features/generation/adapters/types";
import type {
  FrameMessage,
  RenderMessage,
} from "@/features/workbench/protocol";
import { audit } from "./audit";
import { compileComponent } from "./compile";
import { applyForce } from "./force";

export type Stack = {
  /** What the component may import besides React. */
  modules?: Record<string, unknown>;
  /** The library's provider, as the exported package sets it up. */
  Wrap?: React.ComponentType<{
    tokens: Tokens;
    theme: "light" | "dark";
    children: React.ReactNode;
  }>;
  /** Anything outside React that follows the theme or the tokens. */
  apply?(tokens: Tokens, theme: "light" | "dark"): void;
};

const Bare = ({ children }: { children: React.ReactNode }) => <>{children}</>;
const post = (message: FrameMessage) => window.parent.postMessage(message, "*");
const describe = (error: unknown) =>
  (error instanceof Error ? error.message : String(error)).slice(0, 500);

let current: RenderMessage | null = null;
let compiled: { code: string; component: React.ElementType } | null = null;

export function start(stack: Stack = {}) {
  const modules = {
    ...stack.modules,
    react: React,
    "react/jsx-runtime": jsxRuntime,
  };
  const container = document.getElementById("root")!;
  const root = createRoot(container, {
    onUncaughtError: (error) =>
      post({ type: "error", id: current?.id ?? 0, message: describe(error) }),
  });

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

  const applyForced = () => {
    if (current?.force) applyForce(container, current.force);
  };

  // Re-renders and newly generated styles need the forced state again.
  new MutationObserver(applyForced).observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["class", "disabled"],
  });

  let mounted = 0;

  // The content's height, so a full-width frame can be exactly as tall. It
  // also changes without a render: pictures loading, a panel opening.
  new ResizeObserver(() =>
    post({ type: "resize", height: container.offsetHeight }),
  ).observe(container);

  const setTheme = (theme: "light" | "dark") => {
    if (!current) return;
    draw({ ...current, theme });
  };

  function render(message: RenderMessage) {
    // A forced state leaves marks behind, so changing it starts clean.
    if (current && current.force !== message.force) mounted++;
    draw(message);
    if (message.audit)
      audit(container, setTheme).then(
        (result) => post({ type: "audit", id: message.id, ...result }),
        (error) =>
          post({ type: "error", id: message.id, message: describe(error) }),
      );
  }

  function draw(message: RenderMessage) {
    current = message;
    document.documentElement.classList.toggle("dark", message.theme === "dark");
    stack.apply?.(message.tokens, message.theme);
    try {
      if (compiled?.code !== message.code) {
        compiled = {
          code: message.code,
          component: compileComponent(
            message.code,
            modules,
          ) as React.ElementType,
        };
        mounted++;
      }
      const props: Record<string, unknown> = { ...message.props };
      for (const name of message.events)
        props[name] = (value: unknown) =>
          post({ type: "event", name, value: String(value).slice(0, 200) });
      const Component = compiled.component;
      const Wrap = stack.Wrap;
      const element = <Component {...props} />;
      root.render(
        <Boundary key={mounted} id={message.id}>
          {Wrap ? (
            <Wrap tokens={message.tokens} theme={message.theme}>
              {element}
            </Wrap>
          ) : (
            <Bare>{element}</Bare>
          )}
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
    post({
      type: "error",
      id: current?.id ?? 0,
      message: describe(event.error),
    }),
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
}
