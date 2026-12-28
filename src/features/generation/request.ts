import { z } from "zod";

export const generateRequestSchema = z.strictObject({
  prompt: z.string().max(4000),
  framework: z.string().max(20),
  language: z.enum(["ts", "js"]),
  css: z.string().max(20),
  library: z.string().max(20),
  projectId: z.uuid().nullable(),
  requestId: z.uuid(),
});
export type GenerateRequest = z.infer<typeof generateRequestSchema>;

/** One JSON object per line on the response stream. */
export type GenerateEvent =
  | { type: "stage"; stage: string }
  | { type: "done"; id: string; version?: number }
  | { type: "error"; code: string; message: string };

export const refineRequestSchema = z.strictObject({
  componentId: z.uuid(),
  instruction: z.string().max(4000),
  /** Approved requirements the user still wants; others are dropped. */
  keep: z.array(z.string().max(200)).max(30),
  requestId: z.uuid(),
});
export type RefineRequest = z.infer<typeof refineRequestSchema>;
