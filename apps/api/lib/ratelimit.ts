/**
 * Fixed-window rate limiter. Upstash-compatible Redis REST when REDIS_REST_URL is set, otherwise in-memory
 * (per process — fine for local dev and a single instance).
 */
import { env } from "./env";

type Hit = { count: number; resetAt: number };
const g = globalThis as unknown as { __rl?: Map<string, Hit> };
const mem = (g.__rl ??= new Map<string, Hit>());

export interface LimitResult {
  ok: boolean;
  count: number;
  remaining: number;
  retryAfterSec: number;
}

async function redis(cmds: (string | number)[][]): Promise<unknown[]> {
  const r = await fetch(`${env.redisRestUrl.replace(/\/$/, "")}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.redisRestToken}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
  });
  const out = (await r.json()) as { result: unknown }[];
  return out.map((x) => x.result);
}

function memHit(key: string, windowSec: number, add: number): Hit {
  const now = Date.now();
  let h = mem.get(key);
  if (!h || h.resetAt <= now) {
    h = { count: 0, resetAt: now + windowSec * 1000 };
    mem.set(key, h);
  }
  h.count += add;
  if (mem.size > 50_000) for (const [k, v] of mem) if (v.resetAt <= now) mem.delete(k);
  return h;
}

/** Count one hit and check it against `limit` per `windowSec`. */
export async function hit(key: string, limit: number, windowSec: number): Promise<LimitResult> {
  return bump(key, limit, windowSec, 1);
}

/** Read the current count without adding a hit. */
export async function peek(key: string, limit: number, windowSec: number): Promise<LimitResult> {
  return bump(key, limit, windowSec, 0);
}

async function bump(key: string, limit: number, windowSec: number, add: number): Promise<LimitResult> {
  if (env.redisRestUrl) {
    try {
      const k = `rl:${key}`;
      const [count, ttl] = (await redis(
        add ? [["INCRBY", k, add], ["TTL", k]] : [["GET", k], ["TTL", k]],
      )) as [number | string | null, number];
      const c = Number(count ?? 0);
      if (add && (ttl as number) < 0) await redis([["EXPIRE", k, windowSec]]);
      const retry = (ttl as number) > 0 ? (ttl as number) : windowSec;
      return { ok: c <= limit, count: c, remaining: Math.max(0, limit - c), retryAfterSec: retry };
    } catch (e) {
      console.warn("[ratelimit] redis failed, using memory", e);
    }
  }
  const h = memHit(key, windowSec, add);
  return { ok: h.count <= limit, count: h.count, remaining: Math.max(0, limit - h.count), retryAfterSec: Math.max(1, Math.ceil((h.resetAt - Date.now()) / 1000)) };
}

export async function reset(key: string): Promise<void> {
  mem.delete(key);
  if (env.redisRestUrl) {
    try {
      await redis([["DEL", `rl:${key}`]]);
    } catch {
      /* ignore */
    }
  }
}

/** "Once per key per window" (e.g. certificate views once per IP per day). Returns true the first time. */
export async function once(key: string, windowSec: number): Promise<boolean> {
  const r = await hit(`once:${key}`, 1, windowSec);
  return r.count === 1;
}
