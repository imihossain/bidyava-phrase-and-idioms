/** CORS for the web app (localhost:3000), Expo dev origins and the mobile scheme. Credentials + bearer allowed. */
import { NextResponse, type NextRequest } from "next/server";

const ALLOWED = new Set(
  [
    process.env.WEB_URL ?? "http://localhost:3000",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8081",
    "http://localhost:19006",
    "phraseidioms://",
    ...(process.env.CORS_ORIGINS ?? "").split(",").map((s) => s.trim()),
  ].filter(Boolean),
);

const DEV_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|10\.0\.2\.2|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/;

function allowedOrigin(origin: string | null): string | null {
  if (!origin) return null;
  if (ALLOWED.has(origin) || origin.startsWith("phraseidioms://") || origin.startsWith("exp://")) return origin;
  if (process.env.NODE_ENV !== "production" && DEV_ORIGIN_RE.test(origin)) return origin;
  return null;
}

function withCors(res: NextResponse, origin: string | null) {
  if (origin) {
    res.headers.set("Access-Control-Allow-Origin", origin);
    res.headers.set("Access-Control-Allow-Credentials", "true");
    res.headers.append("Vary", "Origin");
  }
  res.headers.set("Access-Control-Expose-Headers", "set-auth-token, Retry-After");
  return res;
}

export function middleware(req: NextRequest) {
  const origin = allowedOrigin(req.headers.get("origin"));
  if (req.method === "OPTIONS") {
    const res = new NextResponse(null, { status: 204 });
    res.headers.set("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    res.headers.set(
      "Access-Control-Allow-Headers",
      req.headers.get("access-control-request-headers") ?? "Content-Type, Authorization, X-Requested-With",
    );
    res.headers.set("Access-Control-Max-Age", "86400");
    return withCors(res, origin);
  }
  return withCors(NextResponse.next(), origin);
}

export const config = { matcher: "/api/:path*" };
