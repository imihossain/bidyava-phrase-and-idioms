/** Authorisation (401 / 403 / 404 on other people's things) and the error envelope. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { call, closeDb, expectEnvelope, signInDemo, signUp, type Session } from "./helpers";

let alice: Session;
let bob: Session;

beforeAll(async () => {
  alice = await signUp({}, "authz-a");
  bob = await signUp({}, "authz-b");
});
afterAll(closeDb);

describe("authz: no session → 401", () => {
  const routes: [string, string][] = [
    ["GET", "/api/v1/me"],
    ["GET", "/api/v1/home"],
    ["GET", "/api/v1/progress"],
    ["GET", "/api/v1/certificates"],
    ["POST", "/api/v1/practice/sessions"],
    ["POST", "/api/v1/exams/english-idioms-basics/attempts"],
    ["POST", "/api/v1/missions/7-day-english-starter/join"],
    ["GET", "/api/v1/user-missions/active"],
    ["GET", "/api/v1/admin/stats"],
  ];
  for (const [m, p] of routes) {
    it(`${m} ${p}`, async () => {
      const r = await call(m, p, m === "GET" ? {} : { body: {} });
      expect(r.status).toBe(401);
      expectEnvelope(r.body);
      expect(r.body.error).toMatchObject({ code: "UNAUTHORIZED", messageKey: "error.session_expired" });
    });
  }
});

describe("authz: learner on admin routes → 403", () => {
  const routes: [string, string][] = [
    ["GET", "/api/v1/admin/stats"],
    ["GET", "/api/v1/admin/items"],
    ["POST", "/api/v1/admin/items"],
    ["GET", "/api/v1/admin/users"],
    ["POST", "/api/v1/admin/questions/generate"],
    ["POST", "/api/v1/admin/items/import"],
    ["PATCH", "/api/v1/admin/certificates/PI-NPYM-58"],
    ["DELETE", "/api/v1/admin/missions/whatever"],
  ];
  for (const [m, p] of routes) {
    it(`${m} ${p}`, async () => {
      const r = await call(m, p, { token: alice.token, ip: alice.ip, ...(m === "GET" || m === "DELETE" ? {} : { body: {} }) });
      expect(r.status).toBe(403);
      expectEnvelope(r.body);
      expect(r.body.error.code).toBe("FORBIDDEN");
    });
  }
});

describe("authz: other people's things → 404", () => {
  it("another user's certificate (by code and by id), its share-links, shares and PATCH", async () => {
    const demo = await signInDemo();
    const list = await demo.get("/api/v1/certificates");
    expect(list.status).toBe(200);
    const cert = list.body.items[0];
    expect(cert).toBeTruthy();
    for (const ref of [cert.code, cert.id]) {
      const r = await alice.get(`/api/v1/certificates/${ref}`);
      expect(r.status).toBe(404);
      expectEnvelope(r.body);
      expect(r.body.error.messageKey).toBe("certificate.not_found");
    }
    expect((await alice.get(`/api/v1/certificates/${cert.id}/share-links?tone=proud`)).status).toBe(404);
    expect((await alice.post(`/api/v1/certificates/${cert.id}/shares`, { target: "COPY_LINK" })).status).toBe(404);
    expect((await alice.patch(`/api/v1/certificates/${cert.id}`, { isPublic: false })).status).toBe(404);
    // the owner still sees it
    expect((await demo.get(`/api/v1/certificates/${cert.id}`)).status).toBe(200);
  });

  it("another user's exam attempt: GET / PUT answers / submit", async () => {
    const a = await alice.post("/api/v1/exams/english-idioms-basics/attempts");
    expect([200, 201]).toContain(a.status);
    const id = a.body.id;
    const q = a.body.questions[0];
    const g = await bob.get(`/api/v1/exam-attempts/${id}`);
    expect(g.status).toBe(404);
    expectEnvelope(g.body);
    expect((await bob.put(`/api/v1/exam-attempts/${id}/answers`, { answers: [{ questionId: q.id, answerText: "x" }] })).status).toBe(404);
    expect((await bob.post(`/api/v1/exam-attempts/${id}/submit`, {})).status).toBe(404);
    // still in progress for its owner
    expect((await alice.get(`/api/v1/exam-attempts/${id}`)).body.status).toBe("IN_PROGRESS");
  });

  it("another user's mission run and practice session", async () => {
    const j = await alice.post("/api/v1/missions/7-day-english-starter/join");
    expect([200, 201]).toContain(j.status);
    expect((await bob.get(`/api/v1/user-missions/${j.body.id}`)).status).toBe(404);
    expect((await bob.get(`/api/v1/user-missions/${j.body.id}/today`)).status).toBe(404);
    expect((await bob.post(`/api/v1/user-missions/${j.body.id}/abandon`)).status).toBe(404);
    const ps = await alice.post("/api/v1/practice/sessions", { mode: "QUIZ", track: "ENGLISH", level: "EASY", count: 3 });
    expect(ps.status).toBe(201);
    expect((await bob.get(`/api/v1/practice/sessions/${ps.body.sessionId}`)).status).toBe(404);
    expect((await bob.post(`/api/v1/practice/sessions/${ps.body.sessionId}/finish`)).status).toBe(404);
  });

  it("unknown ids → 404 with the envelope", async () => {
    for (const p of ["/api/v1/exams/no-such-exam", "/api/v1/missions/no-such-mission", "/api/v1/items/no-such-item", "/api/v1/exam-attempts/nope"]) {
      const r = await alice.get(p);
      expect(r.status, p).toBe(404);
      expectEnvelope(r.body);
      expect(r.body.error.code).toBe("NOT_FOUND");
    }
  });
});

describe("validation: error envelope {error:{code,message,messageKey}}", () => {
  it("bad body → 422 VALIDATION with issues", async () => {
    const r = await alice.post("/api/v1/practice/sessions", { mode: "DANCE", count: -3 });
    expect(r.status).toBe(422);
    expectEnvelope(r.body);
    expect(r.body.error.code).toBe("VALIDATION");
    expect(r.body.error.messageKey).toBe("error.generic");
  });

  it("PATCH /me with an invalid timezone / dailyGoal → 422", async () => {
    expect((await alice.patch("/api/v1/me", { timezone: "Mars/Base" })).status).toBe(422);
    expect((await alice.patch("/api/v1/me", { dailyGoal: 0 })).status).toBe(422);
    const ok = await alice.patch("/api/v1/me", { timezone: "America/New_York", dailyGoal: 5 });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ timezone: "America/New_York", dailyGoal: 5 });
  });

  it("bad query → 422", async () => {
    const r = await alice.get("/api/v1/leaderboard?period=century");
    expect(r.status).toBe(422);
    expectEnvelope(r.body);
  });

  it("malformed JSON → 400 BAD_REQUEST", async () => {
    const r = await call("POST", "/api/v1/practice/sessions", { token: alice.token, ip: alice.ip, rawBody: "{not json" });
    expect(r.status).toBe(400);
    expectEnvelope(r.body);
    expect(r.body.error.code).toBe("BAD_REQUEST");
  });

  it("cron without the secret → 401", async () => {
    expect((await call("POST", "/api/cron/missions-hourly")).status).toBe(401);
    expect((await call("POST", "/api/cron/missions-hourly", { token: "wrong" })).status).toBe(401);
  });
});
