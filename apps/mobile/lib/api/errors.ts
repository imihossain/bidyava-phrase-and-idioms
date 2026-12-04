import type { MessageKey } from "@phrase/shared/copy";

/** Error envelope `{ error: { code, message, messageKey?, vars? } }` turned into a throwable. */
export class ApiError extends Error {
  status: number;
  code: string;
  messageKey?: MessageKey;
  vars?: Record<string, string | number>;
  constructor(opts: { status: number; code: string; message: string; messageKey?: MessageKey; vars?: Record<string, string | number> }) {
    super(opts.message);
    this.name = "ApiError";
    this.status = opts.status;
    this.code = opts.code;
    this.messageKey = opts.messageKey;
    this.vars = opts.vars;
  }
}

/** Network failure (no response at all) → shown as error.offline. */
export class OfflineError extends ApiError {
  constructor() {
    super({ status: 0, code: "OFFLINE", message: "Network request failed", messageKey: "error.offline" });
    this.name = "OfflineError";
  }
}

/** Pick the say() key for any thrown error. */
export function errorKey(e: unknown): { key: MessageKey; vars?: Record<string, string | number> } {
  if (e instanceof ApiError) {
    if (e.messageKey) return { key: e.messageKey, vars: e.vars };
    if (e.status === 0) return { key: "error.offline" };
    if (e.status === 401) return { key: "error.session_expired" };
    if (e.status === 404) return { key: "error.not_found" };
    if (e.status === 429) return { key: "error.rate_limited" };
    if (e.status >= 500) return { key: "error.server" };
  }
  return { key: "error.generic" };
}
