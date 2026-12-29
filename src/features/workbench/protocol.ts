import { z } from "zod";

import type { Tokens } from "@/features/generation/adapters/types";

/** Workbench -> preview frame. Carries only the user's own code and values. */
export type RenderMessage = {
  type: "render";
  id: number;
  code: string;
  props: Record<string, unknown>;
  /** Event props to stub, so their calls can be shown. */
  events: string[];
  force: "hover" | "focus" | "active" | "disabled" | null;
  theme: "light" | "dark";
  /** For the component library's theme. */
  tokens: Tokens;
  /** Also check accessibility and overflow, and report the result. */
  audit?: boolean;
};

/**
 * Preview frame -> workbench. The frame runs untrusted code, so every message
 * is validated and its text is only ever shown as text.
 */
export const frameMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("ready") }),
  z.object({
    type: z.literal("rendered"),
    id: z.number(),
    height: z.number().nonnegative().max(100_000),
  }),
  z.object({
    type: z.literal("resize"),
    height: z.number().nonnegative().max(100_000),
  }),
  z.object({
    type: z.literal("error"),
    id: z.number(),
    message: z.string().max(500),
  }),
  z.object({
    type: z.literal("audit"),
    id: z.number(),
    violations: z
      .array(z.object({ id: z.string().max(80), help: z.string().max(200) }))
      .max(10),
    overflow: z.number().nonnegative().max(100_000),
  }),
  z.object({
    type: z.literal("event"),
    name: z.string().max(60),
    value: z.string().max(200),
  }),
]);
export type FrameMessage = z.infer<typeof frameMessageSchema>;
