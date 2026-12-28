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
}

export type AIErrorCode =
  | "rate_limited"
  | "timeout"
  | "provider_error"
  | "incomplete_output"
  | "not_configured";

export class AIError extends Error {
  constructor(
    readonly code: AIErrorCode,
    /** For logs only; never shown to users and never contains keys. */
    readonly detail?: string,
  ) {
    super(code);
    this.name = "AIError";
  }
}
