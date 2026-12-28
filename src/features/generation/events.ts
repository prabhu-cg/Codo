import type { GenerateEvent } from "./request";

/** Reads the newline-delimited events of an AI endpoint until it finishes. */
export async function readEvents(
  response: Response,
  onStage: (stage: string) => void,
): Promise<Extract<GenerateEvent, { type: "done" }>> {
  const reader = response
    .body!.pipeThrough(new TextDecoderStream())
    .getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    buffer += value ?? "";
    const lines = buffer.split("\n");
    buffer = done ? "" : lines.pop()!;
    for (const line of lines.filter(Boolean)) {
      const event = JSON.parse(line) as GenerateEvent;
      if (event.type === "stage") onStage(event.stage);
      if (event.type === "error") throw new Error(event.message);
      if (event.type === "done") return event;
    }
    if (done) throw new Error("");
  }
}

/** A message worth showing; transport and parse errors are not. */
export const failureMessage = (failure: unknown, fallback: string) =>
  failure instanceof Error &&
  failure.message &&
  !(failure instanceof TypeError) &&
  !(failure instanceof SyntaxError)
    ? failure.message
    : fallback;
