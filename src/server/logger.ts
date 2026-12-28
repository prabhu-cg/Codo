import "server-only";

/**
 * Structured server logging: one JSON object per line. Values under
 * sensitive-looking keys are redacted at any depth, and errors are reduced to
 * name, message and stack. Never pass raw request bodies or provider responses.
 */
type Level = "info" | "warn" | "error";

const SENSITIVE =
  /key|secret|token|password|authorization|cookie|credential|database_url/i;

export function redact(value: unknown, depth = 0): unknown {
  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack };
  }
  if (value === null || typeof value !== "object") return value;
  if (depth > 4) return "[truncated]";
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [
      k,
      SENSITIVE.test(k) ? "[redacted]" : redact(v, depth + 1),
    ]),
  );
}

function write(
  level: Level,
  event: string,
  context?: Record<string, unknown>,
): void {
  console[level](
    JSON.stringify({
      level,
      event,
      time: new Date().toISOString(),
      ...(redact(context ?? {}) as object),
    }),
  );
}

export const logger = {
  info: (event: string, context?: Record<string, unknown>) =>
    write("info", event, context),
  warn: (event: string, context?: Record<string, unknown>) =>
    write("warn", event, context),
  error: (event: string, context?: Record<string, unknown>) =>
    write("error", event, context),
};
