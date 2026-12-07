/**
 * Better Auth handler + our additions:
 *  - sign-in: 5 failures per 15 min per email+IP → 429 auth.too_many_tries; failures carry auth.login_failed {left}
 *  - sign-up: `track` accepted as an alias of preferredTrack; known errors carry a messageKey
 * Better Auth's own `{ code, message }` stays at the top level; our `error` envelope is added next to it.
 */
import { toNextJsHandler } from "better-auth/next-js";
import type { NextRequest } from "next/server";
import type { MessageKey } from "@phrase/shared/copy";
import { auth } from "@/lib/auth";
import { clientIp } from "@/lib/http";
import { hit, peek, reset } from "@/lib/ratelimit";

const handler = toNextJsHandler(auth);
const LOGIN_LIMIT = 5;
const LOGIN_WINDOW = 15 * 60;

export const GET = handler.GET;

export async function POST(req: NextRequest) {
  const path = new URL(req.url).pathname.replace(/^\/api\/auth/, "");
  if (path === "/sign-in/email") return signIn(req);
  if (path === "/sign-up/email") return signUp(req);
  return handler.POST(req);
}

function rebuild(req: NextRequest, body: string): NextRequest {
  const headers = new Headers(req.headers);
  headers.delete("content-length");
  if (process.env.NODE_ENV !== "production" && headers.get("origin") === "null") headers.delete("origin");
  return new Request(req.url, { method: req.method, headers, body }) as NextRequest;
}

async function withEnvelope(res: Response, key: MessageKey, vars?: Record<string, string | number>, status = res.status) {
  let body: Record<string, unknown> = {};
  try {
    body = (await res.clone().json()) as Record<string, unknown>;
  } catch {
    /* empty body */
  }
  const code = typeof body.code === "string" ? body.code : status === 429 ? "RATE_LIMITED" : "BAD_REQUEST";
  const message = typeof body.message === "string" ? body.message : "Request failed";
  const headers = new Headers(res.headers);
  headers.delete("content-length");
  headers.set("content-type", "application/json");
  return new Response(JSON.stringify({ ...body, code, message, error: { code, message, messageKey: key, ...(vars ? { vars } : {}) } }), {
    status,
    headers,
  });
}

function tooMany(retryAfterSec: number) {
  const min = Math.max(1, Math.ceil(retryAfterSec / 60));
  return new Response(
    JSON.stringify({
      code: "TOO_MANY_REQUESTS",
      message: "Too many sign-in attempts",
      error: { code: "RATE_LIMITED", message: "Too many sign-in attempts", messageKey: "auth.too_many_tries", vars: { min } },
    }),
    { status: 429, headers: { "content-type": "application/json", "Retry-After": String(retryAfterSec) } },
  );
}

async function signIn(req: NextRequest) {
  const text = await req.text();
  let email = "";
  try {
    email = String((JSON.parse(text || "{}") as { email?: unknown }).email ?? "").trim().toLowerCase();
  } catch {
    /* better-auth will reject */
  }
  const key = `login:${email}:${clientIp(req)}`;
  const before = await peek(key, LOGIN_LIMIT, LOGIN_WINDOW);
  if (before.count >= LOGIN_LIMIT) return tooMany(before.retryAfterSec);

  const res = await handler.POST(rebuild(req, text));
  if (res.ok) {
    await reset(key);
    return res;
  }
  if (res.status === 401) {
    const r = await hit(key, LOGIN_LIMIT, LOGIN_WINDOW);
    const left = Math.max(0, LOGIN_LIMIT - r.count);
    if (left === 0) return tooMany(r.retryAfterSec);
    return withEnvelope(res, "auth.login_failed", { left });
  }
  if (res.status === 400 || res.status === 422) return withEnvelope(res, "auth.email_invalid");
  return res;
}

async function signUp(req: NextRequest) {
  let text = await req.text();
  try {
    const b = JSON.parse(text || "{}") as Record<string, unknown>;
    if (b.track !== undefined && b.preferredTrack === undefined) b.preferredTrack = b.track;
    delete b.track;
    text = JSON.stringify(b);
  } catch {
    /* better-auth will reject */
  }
  const res = await handler.POST(rebuild(req, text));
  if (res.ok) return res;
  let code = "";
  let message = "";
  try {
    const b = (await res.clone().json()) as { code?: unknown; message?: unknown };
    code = String(b.code ?? "");
    message = String(b.message ?? "");
  } catch {
    /* ignore */
  }
  if (code.startsWith("USER_ALREADY_EXISTS")) return withEnvelope(res, "auth.email_taken");
  if (code.startsWith("PASSWORD_TOO")) return withEnvelope(res, "auth.password_weak");
  // a malformed address fails Better Auth's body schema first (VALIDATION_ERROR "[body.email] …")
  if (code.includes("EMAIL") || (code === "VALIDATION_ERROR" && /email/i.test(message))) return withEnvelope(res, "auth.email_invalid");
  return withEnvelope(res, "error.generic");
}
