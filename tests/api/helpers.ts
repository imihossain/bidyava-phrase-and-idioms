/** HTTP + DB helpers for the API integration tests. Every test file creates its own users. */
import { randomBytes } from "node:crypto";
import { BASE, CRON_SECRET, ORIGIN, TEST_DB_URL, assertTestDb } from "./env";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Json = any;

export interface Res<T = Json> {
  status: number;
  body: T;
  headers: Headers;
}

export interface CallOpts {
  token?: string | null;
  cookie?: string | null;
  body?: unknown;
  rawBody?: string;
  headers?: Record<string, string>;
  /** sent as x-forwarded-for (rate limits are per IP) */
  ip?: string;
}

let ipCounter = 0;
/** A fresh client IP, so per-IP rate limits never leak between tests. */
export function freshIp(): string {
  ipCounter++;
  const r = randomBytes(2);
  return `10.${r[0]}.${r[1]}.${ipCounter % 250}`;
}

export async function call<T = Json>(method: string, path: string, o: CallOpts = {}): Promise<Res<T>> {
  const headers: Record<string, string> = { origin: ORIGIN, "user-agent": "Mozilla/5.0 (api-tests)", ...o.headers };
  if (o.body !== undefined || o.rawBody !== undefined) headers["content-type"] = "application/json";
  if (o.token) headers.authorization = `Bearer ${o.token}`;
  if (o.cookie) headers.cookie = o.cookie;
  if (o.ip) headers["x-forwarded-for"] = o.ip;
  const r = await fetch(BASE + path, { method, headers, body: o.rawBody ?? (o.body !== undefined ? JSON.stringify(o.body) : undefined) });
  const text = await r.text();
  let body: unknown = text;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    /* keep text */
  }
  return { status: r.status, body: body as T, headers: r.headers };
}

export interface Session {
  email: string;
  password: string;
  token: string;
  cookie: string;
  ip: string;
  userId: string;
  get: <T = Json>(path: string, o?: CallOpts) => Promise<Res<T>>;
  post: <T = Json>(path: string, body?: unknown, o?: CallOpts) => Promise<Res<T>>;
  put: <T = Json>(path: string, body?: unknown, o?: CallOpts) => Promise<Res<T>>;
  patch: <T = Json>(path: string, body?: unknown, o?: CallOpts) => Promise<Res<T>>;
  del: <T = Json>(path: string, o?: CallOpts) => Promise<Res<T>>;
}

const cookieOf = (h: Headers) => (h.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; ");

function session(email: string, password: string, token: string, cookie: string, ip: string, userId: string): Session {
  const o = (x?: CallOpts): CallOpts => ({ token, ip, ...x });
  return {
    email,
    password,
    token,
    cookie,
    ip,
    userId,
    get: (p, x) => call("GET", p, o(x)),
    post: (p, b, x) => call("POST", p, { ...o(x), body: b ?? {} }),
    put: (p, b, x) => call("PUT", p, { ...o(x), body: b ?? {} }),
    patch: (p, b, x) => call("PATCH", p, { ...o(x), body: b ?? {} }),
    del: (p, x) => call("DELETE", p, o(x)),
  };
}

export const uniqueEmail = (tag = "t") => `${tag}-${Date.now()}-${randomBytes(3).toString("hex")}@test.example`;

export async function signUp(extra: Record<string, unknown> = {}, tag = "user"): Promise<Session> {
  const email = (extra.email as string) ?? uniqueEmail(tag);
  const password = (extra.password as string) ?? "password123";
  const ip = freshIp();
  const r = await call("POST", "/api/auth/sign-up/email", { ip, body: { name: "Test Learner", ...extra, email, password } });
  if (r.status !== 200) throw new Error(`sign-up failed ${r.status}: ${JSON.stringify(r.body)}`);
  return signIn(email, password, ip);
}

export async function signIn(email: string, password: string, ip = freshIp()): Promise<Session> {
  const r = await call("POST", "/api/auth/sign-in/email", { ip, body: { email, password } });
  if (r.status !== 200) throw new Error(`sign-in failed ${r.status}: ${JSON.stringify(r.body)}`);
  const token = r.headers.get("set-auth-token");
  if (!token) throw new Error("sign-in returned no set-auth-token header");
  return session(email, password, token, cookieOf(r.headers), ip, r.body.user.id);
}

export const signInAdmin = () => signIn("admin@phraseidioms.app", "admin12345");
export const signInDemo = () => signIn("demo@phraseidioms.app", "demo12345");

export async function cron(job: "missions-hourly" | "streaks-daily" | "expire-attempts") {
  return call("POST", `/api/cron/${job}`, { token: CRON_SECRET });
}

/** Answer a public question (practice/exam) with the first option, or the given choice. */
export function firstAnswer(q: Json) {
  if (q.type === "MATCH" && q.match) return { matches: q.match.left.map((l: Json, i: number) => ({ leftId: l.id, rightId: q.match.right[i].id })) };
  if (q.options?.length) return { selectedOptionId: q.options[0].id };
  return { answerText: "zzz" };
}

// ---------------------------------------------------------------------------
// Direct DB access (test DB only) — to read state and fast-forward time
// ---------------------------------------------------------------------------

type Prisma = import("../../packages/db/src/index").PrismaClient;
let client: Prisma | null = null;

export async function db(): Promise<Prisma> {
  if (client) return client;
  assertTestDb();
  process.env.DATABASE_URL = TEST_DB_URL;
  const mod = (await import("../../packages/db/src/index")) as unknown as { PrismaClient: new (o: unknown) => Prisma };
  client = new mod.PrismaClient({ datasourceUrl: TEST_DB_URL });
  return client;
}

export async function closeDb() {
  await client?.$disconnect();
  client = null;
}

/** Correct answer for a question, straight from the DB. */
export async function correctAnswer(questionId: string): Promise<Json> {
  const p = await db();
  const q = await p.question.findUniqueOrThrow({ where: { id: questionId }, include: { options: true } });
  if (q.type === "MATCH") {
    const left = q.options.filter((o) => o.sortOrder < 100);
    const right = q.options.filter((o) => o.sortOrder >= 100);
    return { matches: left.map((l) => ({ leftId: l.id, rightId: right.find((r) => r.matchKey === l.matchKey)!.id })) };
  }
  const c = q.options.find((o) => o.isCorrect);
  if (q.type === "FILL_BLANK" && q.correctAnswer) return c ? { selectedOptionId: c.id, answerText: q.correctAnswer } : { answerText: q.correctAnswer };
  return { selectedOptionId: c!.id };
}

/** A wrong answer for a question. */
export async function wrongAnswer(questionId: string): Promise<Json> {
  const p = await db();
  const q = await p.question.findUniqueOrThrow({ where: { id: questionId }, include: { options: true } });
  if (q.type === "MATCH") {
    const left = q.options.filter((o) => o.sortOrder < 100);
    const right = q.options.filter((o) => o.sortOrder >= 100);
    return { matches: left.map((l) => ({ leftId: l.id, rightId: right.find((r) => r.matchKey !== l.matchKey)!.id })) };
  }
  const w = q.options.find((o) => !o.isCorrect);
  return w ? { selectedOptionId: w.id } : { answerText: "definitely wrong" };
}

export const expectEnvelope = (body: Json) => {
  if (!body?.error || typeof body.error.code !== "string" || typeof body.error.message !== "string" || typeof body.error.messageKey !== "string")
    throw new Error(`not an error envelope: ${JSON.stringify(body)}`);
};

// ---------------------------------------------------------------------------
// Missions: time travel + a short admin-built mission that ends in a certificate
// ---------------------------------------------------------------------------

/** Move a run `days` into the past (unlock dates + start), as if it was joined earlier. Test DB only. */
export async function shiftRunBack(userMissionId: string, days: number) {
  const p = await db();
  await p.$executeRaw`UPDATE "UserMissionDay" SET "unlocksOn" = "unlocksOn" - ${days}::int WHERE "userMissionId" = ${userMissionId}`;
  await p.$executeRaw`UPDATE "UserMission" SET "startedAt" = "startedAt" - make_interval(days => ${days}::int) WHERE "id" = ${userMissionId}`;
}

/** Admin creates a PUBLISHED mission: `days` days, each one LEARN_ITEMS task (target 1) on its own item. */
export async function createShortMission(admin: Session, days = 2, extra: Record<string, unknown> = {}) {
  const items = await admin.get("/api/v1/admin/items?lang=EN&status=PUBLISHED&limit=" + days);
  if (items.status !== 200 || items.body.items.length < days) throw new Error(`need ${days} published EN items`);
  const slug = `t-mission-${Date.now()}-${randomBytes(2).toString("hex")}`;
  const r = await admin.post("/api/v1/admin/missions", {
    slug,
    titleEn: "Test mission",
    titleBn: "টেস্ট মিশন",
    durationDays: days,
    track: "ENGLISH",
    graceDays: 0,
    status: "PUBLISHED",
    ...extra,
    days: Array.from({ length: days }, (_, i) => ({
      dayNumber: i + 1,
      titleEn: `Day ${i + 1}`,
      titleBn: `দিন ${i + 1}`,
      tasks: [{ type: "LEARN_ITEMS", titleEn: "Learn", titleBn: "শেখো", targetCount: 1, itemIds: [items.body.items[i].id] }],
    })),
  });
  if (r.status !== 201) throw new Error(`create mission failed ${r.status}: ${JSON.stringify(r.body)}`);
  return r.body as Json;
}

/** Learn today's item of a run through its LEARN_ITEMS task. Returns the `missionTask` progress. */
export async function learnToday(s: Session, userMissionId: string) {
  const today = await s.get(`/api/v1/user-missions/${userMissionId}/today`);
  if (today.status !== 200 || !today.body.day) throw new Error(`no playable day: ${today.status} ${JSON.stringify(today.body).slice(0, 300)}`);
  const task = today.body.day.tasks.find((t: Json) => t.type === "LEARN_ITEMS" && !t.completed);
  const r = await s.post(`/api/v1/items/${today.body.items[0].id}/learned`, { userMissionTaskId: task.id });
  if (r.status !== 200) throw new Error(`learned failed ${r.status}: ${JSON.stringify(r.body)}`);
  return r.body.missionTask as Json;
}

/** Join a fresh 2-day mission and finish it (day 1 → shift a day back → cron → day 2). */
export async function earnCertificate(s: Session, admin: Session) {
  const m = await createShortMission(admin, 2);
  const join = await s.post(`/api/v1/missions/${m.slug}/join`);
  if (join.status !== 201) throw new Error(`join failed ${join.status}`);
  await learnToday(s, join.body.id);
  await shiftRunBack(join.body.id, 1);
  const c = await cron("missions-hourly");
  if (c.status !== 200) throw new Error(`cron failed ${c.status}`);
  const last = await learnToday(s, join.body.id);
  if (!last.missionCompleted || !last.certificateId) throw new Error(`mission not completed: ${JSON.stringify(last)}`);
  return { mission: m, userMissionId: join.body.id as string, certificateId: last.certificateId as string };
}
