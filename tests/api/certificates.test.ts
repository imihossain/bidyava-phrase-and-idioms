/** Certificates: share-links per tone, share log, holderName lock, isPublic, verify states, view dedupe, rate limit. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { call, closeDb, db, earnCertificate, expectEnvelope, freshIp, signInAdmin, signUp, type Json, type Session } from "./helpers";

let owner: Session;
let admin: Session;
let cert: Json;
let missionId: string;

const verify = (code: string, ip: string, extra: { token?: string; ua?: string } = {}) =>
  call("GET", `/api/v1/certificates/verify/${encodeURIComponent(code)}`, {
    ip,
    token: extra.token,
    headers: extra.ua ? { "user-agent": extra.ua } : {},
  });

beforeAll(async () => {
  admin = await signInAdmin();
  owner = await signUp({ name: "Cert Owner" }, "cert");
  const r = await earnCertificate(owner, admin);
  missionId = r.mission.id;
  cert = (await owner.get(`/api/v1/certificates/${r.certificateId}`)).body;
});
afterAll(async () => {
  await admin.patch(`/api/v1/admin/missions/${missionId}`, { status: "ARCHIVED" });
  await closeDb();
});

describe("certificates: read", () => {
  it("GET by id and by code; list contains it", async () => {
    expect(cert).toMatchObject({ holderName: "Cert Owner", isPublic: true, views: 0, shareCount: 0, revokedAt: null });
    expect((await owner.get(`/api/v1/certificates/${cert.code}`)).body.id).toBe(cert.id);
    expect((await owner.get("/api/v1/certificates")).body.items.map((c: Json) => c.id)).toContain(cert.id);
  });
});

describe("certificates: holderName + share links + share log", () => {
  it("holderName can be corrected before the first share", async () => {
    const r = await owner.patch(`/api/v1/certificates/${cert.id}`, { holderName: "Cert R. Owner" });
    expect(r.status).toBe(200);
    expect(r.body.holderName).toBe("Cert R. Owner");
    expect((await owner.patch(`/api/v1/certificates/${cert.id}`, {})).status).toBe(422);
  });

  for (const tone of ["professional", "proud", "short"] as const) {
    it(`share-links tone=${tone}: caption < 600 chars, URL-encoded network links`, async () => {
      const r = await owner.get(`/api/v1/certificates/${cert.id}/share-links?tone=${tone}`);
      expect(r.status).toBe(200);
      const b = r.body;
      expect(b.tone).toBe(tone);
      expect(b.tones.map((t: Json) => t.id).sort()).toEqual(["professional", "proud", "short"]);
      expect(b.caption.length).toBeGreaterThan(0);
      expect(b.caption.length).toBeLessThan(600);
      expect(b.url).toContain(`/v/${cert.code}`);
      expect(b.caption).toContain(b.url);
      expect(b.linkedinPost).toContain(encodeURIComponent(b.caption));
      expect(b.linkedinUrlOnly).toContain(encodeURIComponent(b.url));
      expect(b.facebook).toContain(`u=${encodeURIComponent(b.url)}`);
      expect(b.linkedinAddToProfile).toContain(encodeURIComponent(cert.code));
      for (const link of [b.linkedinPost, b.linkedinUrlOnly, b.facebook, b.linkedinAddToProfile]) {
        expect(() => new URL(link)).not.toThrow();
        expect(link).not.toMatch(/\s/);
      }
      expect(b.og.title).toContain("Cert R. Owner");
    });
  }

  it("default tone is professional; unknown tone → 422", async () => {
    expect((await owner.get(`/api/v1/certificates/${cert.id}/share-links`)).body.tone).toBe("professional");
    const bad = await owner.get(`/api/v1/certificates/${cert.id}/share-links?tone=angry`);
    expect(bad.status).toBe(422);
    expectEnvelope(bad.body);
  });

  it("shares are logged (201, shareCount grows); then holderName is locked (409)", async () => {
    const a = await owner.post(`/api/v1/certificates/${cert.id}/shares`, { target: "LINKEDIN_POST", tone: "proud" });
    expect(a.status).toBe(201);
    expect(a.body.shareCount).toBe(1);
    const b = await owner.post(`/api/v1/certificates/${cert.id}/shares`, { target: "FACEBOOK", tone: "edited" });
    expect(b.body.shareCount).toBe(2);
    expect((await owner.post(`/api/v1/certificates/${cert.id}/shares`, { target: "TWITTER" })).status).toBe(422);
    const p = await db();
    const rows = await p.certificateShare.findMany({ where: { certificateId: cert.id }, orderBy: { createdAt: "asc" } });
    expect(rows.map((r) => [r.target, r.tone])).toEqual([
      ["LINKEDIN_POST", "proud"],
      ["FACEBOOK", "edited"],
    ]);
    const lock = await owner.patch(`/api/v1/certificates/${cert.id}`, { holderName: "Someone Else" });
    expect(lock.status).toBe(409);
    expectEnvelope(lock.body);
    // same name is fine
    expect((await owner.patch(`/api/v1/certificates/${cert.id}`, { holderName: "Cert R. Owner" })).status).toBe(200);
  });
});

describe("certificates: public verify", () => {
  it("valid → full card; code is case-insensitive", async () => {
    const r = await verify(cert.code.toLowerCase(), freshIp());
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toContain("no-store");
    expect(r.body.state).toBe("valid");
    expect(r.body.certificate).toMatchObject({ code: cert.code, holderName: "Cert R. Owner", missionTitle: "Test mission", track: "ENGLISH" });
    expect(r.body.certificate.stats).toBeTruthy();
  });

  it("isPublic=false → private (no name, no stats); back to true → valid", async () => {
    const off = await owner.patch(`/api/v1/certificates/${cert.id}`, { isPublic: false });
    expect(off.body.isPublic).toBe(false);
    const r = await verify(cert.code, freshIp());
    expect(r.status).toBe(200);
    expect(r.body.state).toBe("private");
    expect(r.body.certificate.holderName).toBeUndefined();
    expect(r.body.certificate.stats).toBeUndefined();
    await owner.patch(`/api/v1/certificates/${cert.id}`, { isPublic: true });
    expect((await verify(cert.code, freshIp())).body.state).toBe("valid");
  });

  it("revoked by an admin → revoked with reason; un-revoke → valid", async () => {
    const rv = await admin.patch(`/api/v1/admin/certificates/${cert.id}`, { revoked: true, revokeReason: "test revoke" });
    expect(rv.status).toBe(200);
    const r = await verify(cert.code, freshIp());
    expect(r.status).toBe(200);
    expect(r.body.state).toBe("revoked");
    expect(r.body.certificate).toMatchObject({ code: cert.code, revokeReason: "test revoke" });
    expect(r.body.certificate.revokedAt).toBeTruthy();
    await admin.patch(`/api/v1/admin/certificates/${cert.id}`, { revoked: false });
    expect((await verify(cert.code, freshIp())).body.state).toBe("valid");
  });

  it("unknown / malformed code → 404 not_found with the envelope", async () => {
    for (const code of ["PI-ZZZZ-ZZ", "nonsense"]) {
      const r = await verify(code, freshIp());
      expect(r.status).toBe(404);
      expect(r.body.state).toBe("not_found");
      expectEnvelope(r.body);
      expect(r.body.error.messageKey).toBe("certificate.not_found");
    }
  });

  it("views: +1 per IP per day; repeat IP, bots and the owner don't count", async () => {
    const p = await db();
    const views = async () => (await p.certificate.findUniqueOrThrow({ where: { id: cert.id } })).views;
    const start = await views();
    const ip = freshIp();
    await verify(cert.code, ip);
    expect(await views()).toBe(start + 1);
    await verify(cert.code, ip);
    expect(await views()).toBe(start + 1);
    await verify(cert.code, freshIp(), { ua: "curl/8.4.0" });
    await verify(cert.code, freshIp(), { ua: "Mozilla/5.0 (compatible; Googlebot/2.1)" });
    await verify(cert.code, freshIp(), { ua: "Mozilla/5.0 HeadlessChrome/120" });
    await verify(cert.code, freshIp(), { token: owner.token });
    expect(await views()).toBe(start + 1);
    const r = await verify(cert.code, freshIp());
    expect(await views()).toBe(start + 2);
    expect(r.body.certificate.views).toBe(start + 2);
  });

  it("rate limit: 60 / min per IP → 429 with Retry-After", async () => {
    const ip = freshIp();
    for (let i = 0; i < 60; i++) {
      const r = await verify("PI-ZZZZ-ZZ", ip);
      expect(r.status, `request ${i + 1}`).toBe(404);
    }
    const r = await verify("PI-ZZZZ-ZZ", ip);
    expect(r.status).toBe(429);
    expectEnvelope(r.body);
    expect(r.body.error.code).toBe("RATE_LIMITED");
    expect(Number(r.headers.get("retry-after"))).toBeGreaterThan(0);
    // other IPs are unaffected
    expect((await verify(cert.code, freshIp())).status).toBe(200);
  });
});
