/**
 * Server-side API calls (RSC, generateMetadata, opengraph-image, route handlers).
 * The rewrite only exists for the browser, so the server calls the API at the absolute `API_ORIGIN`
 * and forwards the visitor's x-forwarded-for, user-agent and cookie: the API rate-limits and counts
 * certificate views per visitor IP, skips bots by user-agent and recognises the owner by session.
 */
import { cache } from "react";
import { headers } from "next/headers";
import { paths, type VerifyResponse } from "@phrase/shared/api";
import { ApiError } from "./errors";
import { USE_MOCKS } from "./index";
import { mockApi } from "./mock";

export const API_ORIGIN = (process.env.API_ORIGIN ?? "http://localhost:4000").replace(/\/$/, "");
const FORWARD = ["x-forwarded-for", "x-real-ip", "user-agent", "cookie", "accept-language"] as const;

async function forwardedHeaders(): Promise<Headers> {
  const out = new Headers({ accept: "application/json" });
  let h: Awaited<ReturnType<typeof headers>> | null = null;
  try { h = await headers(); } catch { /* outside a request (build time) */ }
  if (!h) return out;
  for (const k of FORWARD) {
    const v = h.get(k);
    if (v) out.set(k, v);
  }
  if (!out.has("x-forwarded-for")) {
    const ip = h.get("x-real-ip");
    if (ip) out.set("x-forwarded-for", ip);
  }
  return out;
}

export async function serverGet<T>(path: string, opts: { allow404?: boolean } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API_ORIGIN + path, { headers: await forwardedHeaders(), cache: "no-store" });
  } catch {
    throw new ApiError(0, "NETWORK", "API unreachable", "error.offline");
  }
  const text = await res.text();
  let data: unknown = undefined;
  try { data = text ? JSON.parse(text) : undefined; } catch { data = undefined; }
  if (!res.ok && !(opts.allow404 && res.status === 404)) {
    const err = (data as { error?: { code?: string; message?: string; messageKey?: never; vars?: Record<string, string | number> } } | undefined)?.error;
    throw new ApiError(res.status, err?.code ?? String(res.status), err?.message ?? res.statusText, err?.messageKey, err?.vars);
  }
  return data as T;
}

/** Public verify, once per request (generateMetadata + page + og image share it). */
export const verifyOnServer = cache(async (code: string): Promise<VerifyResponse> => {
  if (USE_MOCKS) return mockApi.verifyCertificate(code);
  return serverGet<VerifyResponse>(paths.certificateVerify(code), { allow404: true });
});
