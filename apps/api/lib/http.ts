/**
 * HTTP helpers: error envelope, zod parsing, route wrapper.
 * Error → `{ error: { code, message, messageKey?, vars?, issues? } }` with a proper status (docs/AGENTS.md).
 */
import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodTypeAny, type z } from "zod";
import { Prisma } from "@phrase/db";
import type { MessageKey } from "@phrase/shared/copy";

export type ErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "EXPIRED"
  | "LIMIT_REACHED"
  | "INTERNAL";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: ErrorCode | string,
    message: string,
    public messageKey?: MessageKey,
    public vars?: Record<string, string | number>,
    public issues?: { path: string; message: string }[],
    public headers?: Record<string, string>,
  ) {
    super(message);
  }
}

export const errors = {
  badRequest: (message = "Bad request", messageKey: MessageKey = "error.generic") => new ApiError(400, "BAD_REQUEST", message, messageKey),
  unauthorized: (message = "Sign in required") => new ApiError(401, "UNAUTHORIZED", message, "error.session_expired"),
  forbidden: (message = "You don't have access to this") => new ApiError(403, "FORBIDDEN", message, "error.generic"),
  notFound: (what = "Resource", messageKey: MessageKey = "error.not_found") => new ApiError(404, "NOT_FOUND", `${what} not found`, messageKey),
  conflict: (message: string, messageKey: MessageKey = "error.generic") => new ApiError(409, "CONFLICT", message, messageKey),
  rateLimited: (retryAfterSec: number) =>
    new ApiError(429, "RATE_LIMITED", "Too many requests", "error.rate_limited", { sec: retryAfterSec }, undefined, { "Retry-After": String(retryAfterSec) }),
  expired: (message: string, messageKey: MessageKey) => new ApiError(410, "EXPIRED", message, messageKey),
  limit: (message: string) => new ApiError(403, "LIMIT_REACHED", message, "error.generic"),
};

export function errorBody(e: ApiError) {
  return {
    error: {
      code: e.code,
      message: e.message,
      ...(e.messageKey ? { messageKey: e.messageKey } : {}),
      ...(e.vars ? { vars: e.vars } : {}),
      ...(e.issues ? { issues: e.issues } : {}),
    },
  };
}

export function errorResponse(e: ApiError) {
  return NextResponse.json(errorBody(e), { status: e.status, headers: e.headers });
}

export function json<T>(body: T, init?: number | ResponseInit) {
  return NextResponse.json(body, typeof init === "number" ? { status: init } : init);
}

function fromZod(err: ZodError) {
  return new ApiError(
    422,
    "VALIDATION",
    "Some fields are invalid",
    "error.generic",
    undefined,
    err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
  );
}

export function toApiError(e: unknown): ApiError {
  if (e instanceof ApiError) return e;
  if (e instanceof ZodError) return fromZod(e);
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === "P2025") return errors.notFound();
    if (e.code === "P2002") return errors.conflict(`Already exists (${String((e.meta?.target as string[] | undefined)?.join(", ") ?? "unique")})`);
    if (e.code === "P2003") return errors.conflict("Referenced by other records");
  }
  console.error("[api] unhandled error", e);
  return new ApiError(500, "INTERNAL", "Something went wrong", "error.server");
}

export async function readJson<S extends ZodTypeAny>(req: Request, schema: S): Promise<z.infer<S>> {
  let raw: unknown = {};
  const text = await req.text();
  if (text.trim()) {
    try {
      raw = JSON.parse(text);
    } catch {
      throw errors.badRequest("Body must be valid JSON");
    }
  }
  const r = schema.safeParse(raw);
  if (!r.success) throw fromZod(r.error);
  return r.data;
}

export function readQuery<S extends ZodTypeAny>(req: Request, schema: S): z.infer<S> {
  const url = new URL(req.url);
  const obj: Record<string, string> = {};
  url.searchParams.forEach((v, k) => {
    if (v !== "") obj[k] = v;
  });
  const r = schema.safeParse(obj);
  if (!r.success) throw fromZod(r.error);
  return r.data;
}

type Ctx<P> = { params: Promise<P> };

/** Wrap a route handler: awaits params, converts thrown errors to the envelope. */
export function route<P = Record<string, string>>(fn: (req: NextRequest, params: P) => Promise<Response> | Response) {
  return async (req: NextRequest, ctx: Ctx<P>) => {
    try {
      const params = (ctx?.params ? await ctx.params : {}) as P;
      return await fn(req, params);
    } catch (e) {
      return errorResponse(toApiError(e));
    }
  };
}

export function clientIp(req: Request): string {
  const xf = req.headers.get("x-forwarded-for");
  if (xf) return xf.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "127.0.0.1";
}

export const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null);

/** Cursor pagination by id (stable order + id tiebreak). */
export function pageOf<T extends { id: string }>(rows: T[], limit: number) {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  return { items, nextCursor: hasMore ? items[items.length - 1].id : null };
}
