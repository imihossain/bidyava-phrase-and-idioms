/** Test environment: the API under test and the test database (never the dev DB). */
import { readFileSync } from "node:fs";
import path from "node:path";

export const ROOT = path.resolve(__dirname, "../..");
export const PORT = Number(process.env.API_TEST_PORT ?? 4100);
export const BASE = process.env.API_TEST_URL ?? `http://localhost:${PORT}`;
export const CRON_SECRET = process.env.API_TEST_CRON_SECRET ?? "test-cron-secret";
/** Origin Better Auth trusts (CSRF check on /api/auth/*). */
export const ORIGIN = "http://localhost:3000";

function readTestDbUrl(): string {
  const file = path.join(ROOT, "packages/db/.env.test");
  const m = /^DATABASE_URL\s*=\s*"?([^"\n]+)"?/m.exec(readFileSync(file, "utf8"));
  if (!m) throw new Error(`DATABASE_URL missing in ${file}`);
  return m[1];
}

export const TEST_DB_URL = readTestDbUrl();

/** Refuse to touch anything that is not the test database. */
export function assertTestDb(url = TEST_DB_URL) {
  const db = new URL(url).pathname.replace(/^\//, "");
  if (db !== "phrase_idioms_test") throw new Error(`Refusing to run API tests against "${db}" — expected phrase_idioms_test`);
}
