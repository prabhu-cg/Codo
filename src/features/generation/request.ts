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
  | { type: "done"; id: string }
  | { type: "error"; code: string; message: string };
