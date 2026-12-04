import type { MessageKey } from "@phrase/shared/copy";

/** Error thrown by every api function; maps the `{ error: { code, message, messageKey?, vars? } }` envelope. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public messageKey?: MessageKey,
    public vars?: Record<string, string | number>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Best message key for an unknown error (offline, timeout, server …). */
export function errorKey(e: unknown): MessageKey {
  if (e instanceof ApiError) {
    if (e.messageKey) return e.messageKey;
    if (e.status === 0) return "error.offline";
    if (e.status === 401) return "error.session_expired";
    if (e.status === 404) return "error.not_found";
    if (e.status === 408) return "error.timeout";
    if (e.status === 429) return "error.rate_limited";
    if (e.status >= 500) return "error.server";
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "error.offline";
  return "error.generic";
}
