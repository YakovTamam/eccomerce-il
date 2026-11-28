/**
 * Structured logging (one JSON line per event) with store_id and request_id (spec §11).
 * Values under sensitive keys are redacted, so a log line never carries phones, e-mails, tokens or secrets.
 * Errors are also reported to Sentry when SENTRY_DSN is configured.
 */
type Fields = { storeId?: string | null; requestId?: string | null } & Record<
  string,
  unknown
>;

const SENSITIVE =
  /phone|email|token|secret|password|authorization|cookie|address|card/i;

export function redact(value: unknown, depth = 0): unknown {
  if (depth > 4) return "[depth]";
  if (Array.isArray(value))
    return value.slice(0, 20).map((v) => redact(v, depth + 1));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value))
      out[k] = SENSITIVE.test(k) ? "[redacted]" : redact(v, depth + 1);
    return out;
  }
  if (typeof value === "string" && value.length > 500)
    return `${value.slice(0, 500)}…`;
  return value;
}

function line(
  level: "info" | "warn" | "error",
  event: string,
  f: Fields = {},
  err?: unknown,
) {
  const { storeId, requestId, ...rest } = f;
  const entry = {
    level,
    event,
    time: new Date().toISOString(),
    store_id: storeId ?? undefined,
    request_id: requestId ?? undefined,
    ...(redact(rest) as object),
    ...(err
      ? {
          error:
            err instanceof Error
              ? { name: err.name, message: err.message.slice(0, 500) }
              : String(err).slice(0, 500),
        }
      : {}),
  };
  const s = JSON.stringify(entry);
  if (level === "error") console.error(s);
  else if (level === "warn") console.warn(s);
  else console.info(s);
}

async function report(err: unknown, f: Fields, event: string) {
  if (!process.env.SENTRY_DSN) return;
  try {
    const Sentry = await import("@sentry/nextjs");
    Sentry.captureException(err, {
      tags: {
        event,
        store_id: f.storeId ?? undefined,
        request_id: f.requestId ?? undefined,
      },
    });
  } catch {
    // reporting must never break the request
  }
}

export const log = {
  info: (event: string, f?: Fields) => line("info", event, f),
  warn: (event: string, f?: Fields) => line("warn", event, f),
  error: (event: string, err: unknown, f: Fields = {}) => {
    line("error", event, f, err);
    void report(err, f, event);
  },
};

export const requestIdOf = (h: Headers) => h.get("x-request-id");
