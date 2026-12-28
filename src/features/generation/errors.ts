export const ERROR_MESSAGES = {
  invalid_prompt:
    "Describe the component in at least a short sentence (up to 1,500 characters).",
  unsupported: "Codo can't build that yet.",
  unclear: "Tell us more about the component you want.",
  incomplete_output: "The AI response was cut off. Try a smaller component.",
  invalid_spec:
    "The AI produced a specification that didn't pass our checks. Try rewording your request.",
  build_failed: "The generated code didn't pass validation.",
  unsupported_stack: "That technology combination isn't supported yet.",
  rate_limited: "The AI service is busy. Wait a minute and try again.",
  too_many_requests:
    "You're generating too quickly. Wait a minute and try again.",
  daily_limit:
    "Codo has reached today's generation capacity. Try again tomorrow.",
  quota_exceeded: "You've used all your managed generations this month.",
  timeout: "Generation took too long. Try again, or ask for something smaller.",
  provider_error: "The AI service returned an error. Try again shortly.",
  not_configured: "Generation isn't configured on this server yet.",
  internal: "Something went wrong. Try again.",
} as const;

export type ErrorCode = keyof typeof ERROR_MESSAGES;

export class GenerationError extends Error {
  constructor(
    readonly code: ErrorCode,
    /** Safe to show the user; adds to the standard message. */
    readonly detail?: string,
  ) {
    super(code);
    this.name = "GenerationError";
  }

  get userMessage(): string {
    return this.detail
      ? `${ERROR_MESSAGES[this.code]} ${this.detail}`
      : ERROR_MESSAGES[this.code];
  }
}
