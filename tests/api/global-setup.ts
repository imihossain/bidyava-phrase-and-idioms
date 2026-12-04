/**
 * Vitest globalSetup for the API project:
 *  1. `prisma migrate deploy` + idempotent seed on phrase_idioms_test (skip with API_TEST_SKIP_RESET=1).
 *     Non-destructive on purpose: Prisma refuses `migrate reset` when run by an AI agent, and the
 *     suites never rely on an empty DB (each file creates its own users/content). For a full wipe a
 *     human can run `pnpm --filter @phrase/db migrate:test` (or `prisma migrate reset` against the test URL).
 *  2. boot the real API (`next dev -p 4100`, build dir .next-test) against the test DB
 *     (skip by pointing API_TEST_URL at a server you started yourself)
 *  3. tear the server down afterwards
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, openSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { BASE, CRON_SECRET, PORT, ROOT, TEST_DB_URL, assertTestDb } from "./env";

let server: ChildProcess | null = null;
/** `next dev` with a custom distDir rewrites these two files to point at .next-test; put them back afterwards. */
const touched = ["apps/api/tsconfig.json", "apps/api/next-env.d.ts"];
let snapshot: Map<string, string> | null = null;

function run(cmd: string, args: string[], cwd: string, env: NodeJS.ProcessEnv) {
  const r = spawnSync(cmd, args, { cwd, env, stdio: ["ignore", "pipe", "pipe"], encoding: "utf8" });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(" ")} failed (${r.status}):\n${r.stdout}\n${r.stderr}`);
  return r.stdout;
}

async function waitForHealth(timeoutMs: number) {
  const until = Date.now() + timeoutMs;
  let last = "";
  while (Date.now() < until) {
    if (server && server.exitCode !== null) throw new Error(`API server exited early (code ${server.exitCode}) — see tests/.logs/api-server.log`);
    try {
      const r = await fetch(`${BASE}/api/health`);
      if (r.ok) return;
      last = `HTTP ${r.status}`;
    } catch (e) {
      last = String(e);
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`API did not become healthy at ${BASE} in ${timeoutMs} ms (${last})`);
}

/** Every route under apps/api/app/api as a concrete URL ([param] → "warmup"). */
function routeUrls(dir: string, prefix = "/api"): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isFile() && e.name === "route.ts") out.push(prefix);
    if (!e.isDirectory()) continue;
    const seg = e.name.startsWith("[...") ? "warmup/x" : e.name.startsWith("[") ? "warmup" : e.name;
    out.push(...routeUrls(path.join(dir, e.name), `${prefix}/${seg}`));
  }
  return out;
}

/**
 * `next dev` compiles a route on its first request (tens of seconds on a busy machine). Hit every
 * route once up front so the tests measure the API, not the compiler. Status codes don't matter here.
 */
async function warmRoutes(apiDir: string) {
  const urls = routeUrls(path.join(apiDir, "app/api"));
  const queue = [...urls];
  const worker = async () => {
    for (let u = queue.shift(); u; u = queue.shift()) {
      try {
        await fetch(`${BASE}${u}`, { signal: AbortSignal.timeout(180_000) });
      } catch {
        /* a slow compile still warms the route */
      }
    }
  };
  await Promise.all([worker(), worker()]);
}

export async function setup() {
  assertTestDb();
  const dbEnv = { ...process.env, DATABASE_URL: TEST_DB_URL };
  const dbDir = path.join(ROOT, "packages/db");
  const bin = (dir: string, name: string) => path.join(dir, "node_modules/.bin", name);

  if (process.env.API_TEST_SKIP_RESET !== "1") {
    run(bin(dbDir, "prisma"), ["migrate", "deploy"], dbDir, dbEnv);
    run(bin(dbDir, "tsx"), ["prisma/seed.ts"], dbDir, dbEnv);
  }

  if (process.env.API_TEST_URL) {
    await waitForHealth(10_000);
    return;
  }

  try {
    const r = await fetch(`${BASE}/api/health`);
    if (r.ok) throw new Error(`Port ${PORT} is already serving something — stop it or set API_TEST_URL`);
  } catch (e) {
    if (String(e).includes("already serving")) throw e;
  }

  snapshot = new Map(touched.filter((f) => existsSync(path.join(ROOT, f))).map((f) => [f, readFileSync(path.join(ROOT, f), "utf8")]));
  const apiDir = path.join(ROOT, "apps/api");
  const logDir = path.join(ROOT, "tests/.logs");
  if (!existsSync(logDir)) mkdirSync(logDir, { recursive: true });
  const log = openSync(path.join(logDir, "api-server.log"), "w");
  server = spawn(bin(apiDir, "next"), ["dev", "-p", String(PORT)], {
    cwd: apiDir,
    detached: true, // own process group, so teardown can kill next's workers too
    stdio: ["ignore", log, log],
    env: {
      ...process.env,
      NODE_ENV: "development",
      DATABASE_URL: TEST_DB_URL,
      BETTER_AUTH_URL: BASE,
      CRON_SECRET,
      NEXT_DIST_DIR: ".next-test",
      NEXT_TELEMETRY_DISABLED: "1",
      REDIS_REST_URL: "",
      UPSTASH_REDIS_REST_URL: "",
      RESEND_API_KEY: "",
      EXPO_ACCESS_TOKEN: "",
    },
  });
  await waitForHealth(180_000);
  await warmRoutes(apiDir);
}

function restoreFiles() {
  for (const [f, text] of snapshot ?? []) {
    const full = path.join(ROOT, f);
    if (readFileSync(full, "utf8") !== text) writeFileSync(full, text);
  }
  snapshot = null;
}

export async function teardown() {
  if (!server?.pid) return;
  try {
    process.kill(-server.pid, "SIGTERM");
  } catch {
    /* already gone */
  }
  await new Promise((r) => setTimeout(r, 1000));
  try {
    process.kill(-server.pid, "SIGKILL");
  } catch {
    /* already gone */
  }
  server = null;
  restoreFiles();
}
