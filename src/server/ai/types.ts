/** Provider-neutral. Nothing outside src/server/ai knows a vendor's formats. */
export type AIRequest = {
  system: string;
  user: string;
  schemaName: string;
  schema: Record<string, unknown>;
  signal: AbortSignal;
  /** Upper bound on the reply; smaller leaves room for a larger prompt. */
  maxOutputTokens?: number;
};

export type AIResult = {
  data: unknown;
  model: string;
  usage: { inputTokens: number; outputTokens: number };
};

export interface AIProvider {
  id: string;
  generateStructured(request: AIRequest): Promise<AIResult>;
  /** Proves the key works and can use the model, without spending tokens. */
  checkAccess(signal: AbortSignal): Promise<void>;
}

export type AIErrorCode =
  | "rate_limited"
  | "timeout"
  | "provider_error"
  | "incomplete_output"
  | "not_configured"
  | "invalid_key"
  | "model_unavailable"
  | "no_credit"
  | "refused";

export class AIError extends Error {
  /** True when the user's own key was used, so the message can say so. */
  byok = false;

  constructor(
    readonly code: AIErrorCode,
    /** For logs only; never shown to users and never contains keys. */
    readonly detail?: string,
  ) {
    super(code);
    this.name = "AIError";
  }
}
