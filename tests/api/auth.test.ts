import { afterAll, describe, expect, it } from "vitest";
import { call, closeDb, db, expectEnvelope, freshIp, signIn, signUp, uniqueEmail } from "./helpers";

afterAll(closeDb);

describe("auth: sign up", () => {
  it("creates a learner, accepts `track` as an alias, never lets the client pick a role", async () => {
    const s = await signUp({ track: "BANGLA", dailyGoal: 7, timezone: "Europe/London", role: "ADMIN" }).catch(async () =>
      // Better Auth may reject an input:false field outright — then sign up without it
      signUp({ track: "BANGLA", dailyGoal: 7, timezone: "Europe/London" }),
    );
    const me = await s.get("/api/v1/me");
    expect(me.status).toBe(200);
    expect(me.body).toMatchObject({ email: s.email, role: "USER", track: "BANGLA", dailyGoal: 7, timezone: "Europe/London", onboarded: false });
    expect(me.body.xp).toMatchObject({ xp: 0, level: 1 });
  });

  it("drops invalid profile values instead of storing them", async () => {
    const s = await signUp({ track: "KLINGON", dailyGoal: 1000, timezone: "Mars/Base", voice: "ROBOT" });
    const me = await s.get("/api/v1/me");
    expect(me.body).toMatchObject({ track: "MIXED", dailyGoal: 10, timezone: "Asia/Dhaka", voice: "MIXED" });
  });

  it("lower-cases the email", async () => {
    const email = uniqueEmail("Case").replace("case", "CaSe");
    const s = await signUp({ email });
    expect((await s.get("/api/v1/me")).body.email).toBe(email.toLowerCase());
  });

  it("duplicate email → error with auth.email_taken", async () => {
    const s = await signUp();
    const r = await call("POST", "/api/auth/sign-up/email", { ip: freshIp(), body: { email: s.email, password: "password123", name: "Dup" } });
    expect([400, 409, 422]).toContain(r.status);
    expectEnvelope(r.body);
    expect(r.body.error.messageKey).toBe("auth.email_taken");
  });

  it("weak (short) password → 400 with auth.password_weak", async () => {
    const r = await call("POST", "/api/auth/sign-up/email", { ip: freshIp(), body: { email: uniqueEmail(), password: "short1", name: "Weak" } });
    expect(r.status).toBe(400);
    expectEnvelope(r.body);
    expect(r.body.error.messageKey).toBe("auth.password_weak");
  });

  it("invalid email → error with auth.email_invalid", async () => {
    const r = await call("POST", "/api/auth/sign-up/email", { ip: freshIp(), body: { email: "not-an-email", password: "password123", name: "X" } });
    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(r.status).toBeLessThan(500);
    expect(r.body.error.messageKey).toBe("auth.email_invalid");
  });
});

describe("auth: sign in", () => {
  it("returns a bearer token (set-auth-token) and a session cookie", async () => {
    const s = await signUp();
    expect(s.token.length).toBeGreaterThan(10);
    expect(s.cookie).toMatch(/session_token=/);
  });

  it("wrong password → 401 auth.login_failed with tries left", async () => {
    const s = await signUp();
    const ip = freshIp();
    const r = await call("POST", "/api/auth/sign-in/email", { ip, body: { email: s.email, password: "wrongpass1" } });
    expect(r.status).toBe(401);
    expectEnvelope(r.body);
    expect(r.body.error).toMatchObject({ messageKey: "auth.login_failed", vars: { left: 4 } });
    const r2 = await call("POST", "/api/auth/sign-in/email", { ip, body: { email: s.email, password: "wrongpass1" } });
    expect(r2.body.error.vars.left).toBe(3);
  });

  it("unknown email → 401 too (no account enumeration)", async () => {
    const r = await call("POST", "/api/auth/sign-in/email", { ip: freshIp(), body: { email: uniqueEmail("ghost"), password: "password123" } });
    expect(r.status).toBe(401);
    expect(r.body.error.messageKey).toBe("auth.login_failed");
  });

  it("locks out after 5 failures per email+IP → 429 auth.too_many_tries + Retry-After", async () => {
    const s = await signUp();
    const ip = freshIp();
    const statuses: number[] = [];
    for (let i = 0; i < 5; i++) {
      const r = await call("POST", "/api/auth/sign-in/email", { ip, body: { email: s.email, password: `wrong-${i}-pass` } });
      statuses.push(r.status);
      if (r.status === 429) {
        expect(r.body.error).toMatchObject({ code: "RATE_LIMITED", messageKey: "auth.too_many_tries" });
        expect(r.body.error.vars.min).toBeGreaterThanOrEqual(1);
        expect(Number(r.headers.get("retry-after"))).toBeGreaterThan(0);
      }
    }
    expect(statuses).toEqual([401, 401, 401, 401, 429]);
    // even the right password is refused from that IP now
    const locked = await call("POST", "/api/auth/sign-in/email", { ip, body: { email: s.email, password: s.password } });
    expect(locked.status).toBe(429);
    expect(locked.body.error.messageKey).toBe("auth.too_many_tries");
    // another IP is not affected
    const other = await call("POST", "/api/auth/sign-in/email", { ip: freshIp(), body: { email: s.email, password: s.password } });
    expect(other.status).toBe(200);
  });

  it("a successful sign-in resets the failure counter", async () => {
    const s = await signUp();
    const ip = freshIp();
    for (let i = 0; i < 4; i++) await call("POST", "/api/auth/sign-in/email", { ip, body: { email: s.email, password: "nopenope1" } });
    expect((await call("POST", "/api/auth/sign-in/email", { ip, body: { email: s.email, password: s.password } })).status).toBe(200);
    const r = await call("POST", "/api/auth/sign-in/email", { ip, body: { email: s.email, password: "nopenope1" } });
    expect(r.status).toBe(401);
    expect(r.body.error.vars.left).toBe(4);
  });
});

describe("auth: cookie vs bearer", () => {
  it("both identify the same user; nothing / garbage → 401 error.session_expired", async () => {
    const s = await signUp();
    const viaCookie = await call("GET", "/api/v1/me", { cookie: s.cookie });
    const viaBearer = await call("GET", "/api/v1/me", { token: s.token });
    expect(viaCookie.status).toBe(200);
    expect(viaBearer.status).toBe(200);
    expect(viaCookie.body.id).toBe(viaBearer.body.id);
    for (const r of [await call("GET", "/api/v1/me"), await call("GET", "/api/v1/me", { token: "garbage.token.value" })]) {
      expect(r.status).toBe(401);
      expectEnvelope(r.body);
      expect(r.body.error).toMatchObject({ code: "UNAUTHORIZED", messageKey: "error.session_expired" });
    }
  });

  it("sign-out invalidates the session", async () => {
    const s = await signIn((await signUp()).email, "password123");
    const out = await call("POST", "/api/auth/sign-out", { token: s.token, body: {} });
    expect(out.status).toBe(200);
    expect((await call("GET", "/api/v1/me", { token: s.token })).status).toBe(401);
  });

  it("the user row is created in the test DB", async () => {
    const s = await signUp();
    const p = await db();
    const u = await p.user.findUnique({ where: { email: s.email } });
    expect(u?.role).toBe("USER");
  });
});
