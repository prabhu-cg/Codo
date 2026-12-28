import { GenerationError } from "./errors";

export const MAX_PROMPT = 1500;

/** Deterministic clean-up before any AI sees the text. */
export function parsePrompt(input: string): string {
  const prompt = input
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (prompt.length < 12 || prompt.length > MAX_PROMPT || !/\s/.test(prompt)) {
    throw new GenerationError("invalid_prompt");
  }
  return prompt;
}
