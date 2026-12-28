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
  too_many_concurrent:
    "You already have two generations running. Wait for one to finish.",
  refused: "The AI provider declined this request. Try rewording it.",
  invalid_key:
    "The AI service rejected Codo's key. This is a problem on our side.",
  model_unavailable: "That AI model isn't available. Try again later.",
  no_credit: "The AI service can't take requests right now. Try again later.",
  byok_invalid_key:
    "Your provider rejected your API key. Replace it on the Providers page.",
  byok_model_unavailable:
    "Your key can't use the selected model. Choose another on the Providers page.",
  byok_no_credit:
    "Your provider account is out of credit or quota. Check its billing.",
  byok_rate_limited:
    "Your provider is rate limiting your key. Wait a minute and try again.",
  byok_provider_error: "Your provider returned an error. Try again shortly.",
  byok_not_configured:
    "Your provider connection is missing. Check the Providers page.",
  byok_daily_limit:
    "You've reached today's limit for generations with your own key. Try again tomorrow.",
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
