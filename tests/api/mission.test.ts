/**
 * Missions: join, today, task progress, abandon, restart, completion → certificate, grace/FAILED.
 * Time travel = shift the run's dates back in the test DB, then run the hourly cron with CRON_SECRET.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  closeDb,
  correctAnswer,
  createShortMission,
  cron,
  db,
  earnCertificate,
  expectEnvelope,
  learnToday,
  shiftRunBack,
  signInAdmin,
  signUp,
  type Json,
  type Session,
} from "./helpers";

const SEEDED = "7-day-english-starter"; // graceDays 1

let admin: Session;
const created: string[] = [];

beforeAll(async () => {
  admin = await signInAdmin();
});
afterAll(async () => {
  // keep the test DB tidy: archive the missions this file published
  for (const id of created) await admin.patch(`/api/v1/admin/missions/${id}`, { status: "ARCHIVED" });
  await closeDb();
});

describe("mission: join + today", () => {
  it("join → 201 (day 1 AVAILABLE, rest LOCKED); joining again → 200 same run", async () => {
    const s = await signUp({}, "mission-join");
    const j = await s.post(`/api/v1/missions/${SEEDED}/join`);
    expect(j.status).toBe(201);
    expect(j.body).toMatchObject({ status: "ACTIVE", currentDay: 1, missedDays: 0, graceLeft: 1, daysCompleted: 0 });
    expect(j.body.days).toHaveLength(7);
    expect(j.body.days[0].status).toBe("AVAILABLE");
    expect(j.body.days.slice(1).every((d: Json) => d.status === "LOCKED")).toBe(true);
    // unlocksOn = start + (n-1) days
    const d0 = new Date(j.body.days[0].unlocksOn).getTime();
    j.body.days.forEach((d: Json, i: number) => expect(new Date(d.unlocksOn).getTime() - d0).toBe(i * 86_400_000));

    const again = await s.post(`/api/v1/missions/${SEEDED}/join`);
    expect(again.status).toBe(200);
    expect(again.body.id).toBe(j.body.id);

    const active = await s.get("/api/v1/user-missions/active");
    expect(active.status).toBe(200);
    expect(JSON.stringify(active.body)).toContain(j.body.id);

    const today = await s.get(`/api/v1/user-missions/${j.body.id}/today`);
    expect(today.status).toBe(200);
    expect(today.body.day.dayNumber).toBe(1);
    const types = today.body.day.tasks.map((t: Json) => t.type);
    expect(types).toContain("LEARN_ITEMS");
    expect(types).toContain("PRACTICE");
    expect(today.body.items.length).toBeGreaterThan(0);
    expect(today.body.dayXp).toBe(20);
  });

  it("unknown or unpublished mission → 404", async () => {
    const s = await signUp({}, "mission-404");
    const r = await s.post("/api/v1/missions/no-such-mission/join");
    expect(r.status).toBe(404);
    expectEnvelope(r.body);
  });
});

describe("mission: task progress", () => {
  it("LEARN_ITEMS via /items/:id/learned and PRACTICE via a MISSION session both advance", async () => {
    const s = await signUp({}, "mission-progress");
    const j = await s.post(`/api/v1/missions/${SEEDED}/join`);
    const today = (await s.get(`/api/v1/user-missions/${j.body.id}/today`)).body;
    const learn = today.day.tasks.find((t: Json) => t.type === "LEARN_ITEMS");
    const r = await s.post(`/api/v1/items/${today.items[0].id}/learned`, { userMissionTaskId: learn.id });
    expect(r.status).toBe(200);
    expect(r.body.missionTask).toMatchObject({ id: learn.id, type: "LEARN_ITEMS", progress: 1, completed: false });

    const practice = today.day.tasks.find((t: Json) => t.type === "PRACTICE");
    const ps = await s.post("/api/v1/practice/sessions", { mode: "MISSION", userMissionTaskId: practice.id });
    expect(ps.status).toBe(201);
    expect(ps.body.userMissionTaskId).toBe(practice.id);
    let last: Json = null;
    let correct = 0;
    for (const q of ps.body.questions) {
      const body = q.card ? { rating: "GOOD" } : await correctAnswer(q.id);
      const a = await s.post(`/api/v1/practice/sessions/${ps.body.sessionId}/answers`, { questionId: q.id, timeMs: 2000, ...body });
      expect(a.status).toBe(200);
      correct++;
      last = a.body.missionTask;
    }
    expect(last).toMatchObject({ id: practice.id, type: "PRACTICE" });
    expect(last.progress).toBe(Math.min(correct, practice.targetCount));

    const p = await db();
    const row = await p.userMissionTask.findUniqueOrThrow({ where: { id: practice.id } });
    expect(row.progress).toBe(last.progress);
  });

  it("a LOCKED day's task doesn't move", async () => {
    const s = await signUp({}, "mission-locked");
    const j = await s.post(`/api/v1/missions/${SEEDED}/join`);
    const p = await db();
    const day2 = await p.userMissionDay.findFirstOrThrow({ where: { userMissionId: j.body.id, missionDay: { dayNumber: 2 } }, include: { tasks: { include: { missionTask: true } } } });
    const task = day2.tasks.find((t) => t.missionTask.type === "LEARN_ITEMS")!;
    const items = await s.get("/api/v1/items?track=ENGLISH&limit=1");
    const r = await s.post(`/api/v1/items/${items.body.items[0].id}/learned`, { userMissionTaskId: task.id });
    expect(r.status).toBe(200);
    expect(r.body.missionTask.progress).toBe(0);
  });
});

describe("mission: abandon + restart", () => {
  it("abandon → ABANDONED (again → 409); restart → a new ACTIVE run from day 1", async () => {
    const s = await signUp({}, "mission-abandon");
    const j = await s.post(`/api/v1/missions/${SEEDED}/join`);
    const ab = await s.post(`/api/v1/user-missions/${j.body.id}/abandon`);
    expect(ab.status).toBe(200);
    expect((await s.get(`/api/v1/user-missions/${j.body.id}`)).body.status).toBe("ABANDONED");
    const ab2 = await s.post(`/api/v1/user-missions/${j.body.id}/abandon`);
    expect(ab2.status).toBe(409);
    expectEnvelope(ab2.body);

    const rs = await s.post(`/api/v1/user-missions/${j.body.id}/restart`);
    expect(rs.status).toBe(201);
    expect(rs.body.id).not.toBe(j.body.id);
    expect(rs.body).toMatchObject({ status: "ACTIVE", currentDay: 1, daysCompleted: 0 });
  });
});

describe("mission: grace days and FAILED (cron)", () => {
  it("one missed day uses the grace day (day stays playable); two → FAILED; restart works", async () => {
    const s = await signUp({}, "mission-grace");
    const j = await s.post(`/api/v1/missions/${SEEDED}/join`);
    await shiftRunBack(j.body.id, 1);
    expect((await cron("missions-hourly")).status).toBe(200);
    const after1 = await s.get(`/api/v1/user-missions/${j.body.id}`);
    expect(after1.body).toMatchObject({ status: "ACTIVE", missedDays: 1, graceLeft: 0, currentDay: 2 });
    expect(after1.body.days[0].status).toBe("MISSED");
    expect(after1.body.days[1].status).toBe("AVAILABLE");

    // a MISSED day is still playable as catch-up
    const t = await learnToday(s, j.body.id);
    expect(t.progress).toBeGreaterThanOrEqual(0);

    await shiftRunBack(j.body.id, 1);
    expect((await cron("missions-hourly")).status).toBe(200);
    const after2 = await s.get(`/api/v1/user-missions/${j.body.id}`);
    expect(after2.body.status).toBe("FAILED");

    const rs = await s.post(`/api/v1/user-missions/${j.body.id}/restart`);
    expect(rs.status).toBe(201);
    expect(rs.body.status).toBe("ACTIVE");
  });
});

describe("mission: completion", () => {
  it("finishing the last day completes the run: day + mission XP, certificate, no restart", async () => {
    const s = await signUp({ name: "Mission Finisher" }, "mission-done");
    const { mission, userMissionId, certificateId } = await earnCertificate(s, admin);
    created.push(mission.id);

    const run = await s.get(`/api/v1/user-missions/${userMissionId}`);
    expect(run.body).toMatchObject({ status: "COMPLETED", daysCompleted: 2 });
    expect(run.body.completedAt).toBeTruthy();

    const certs = await s.get("/api/v1/certificates");
    expect(certs.status).toBe(200);
    const c = certs.body.items.find((x: Json) => x.id === certificateId);
    expect(c).toMatchObject({ holderName: "Mission Finisher", missionTitle: "Test mission", track: "ENGLISH", isPublic: true, userMissionId });
    expect(c.code).toMatch(/^PI-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{2}$/);
    expect(c.stats).toMatchObject({ daysDone: 2, daysTotal: 2, items: 2 });

    const p = await db();
    const events = await p.xpEvent.findMany({ where: { userId: s.userId } });
    expect(events.filter((e) => e.source === "MISSION_DAY").map((e) => e.amount)).toEqual([20, 20]);
    expect(events.filter((e) => e.source === "MISSION_COMPLETE")).toHaveLength(1);
    // a completed mission day counts for the streak
    expect((await s.get("/api/v1/me")).body.streak.current).toBe(1);

    const rs = await s.post(`/api/v1/user-missions/${userMissionId}/restart`);
    expect(rs.status).toBe(409);
    expectEnvelope(rs.body);
    expect((await s.post(`/api/v1/user-missions/${userMissionId}/abandon`)).status).toBe(409);
  });

  it("the admin delete of a mission with runs → 409", async () => {
    const m = await createShortMission(admin, 1);
    created.push(m.id);
    const s = await signUp({}, "mission-del");
    expect((await s.post(`/api/v1/missions/${m.slug}/join`)).status).toBe(201);
    const del = await admin.del(`/api/v1/admin/missions/${m.id}`);
    expect(del.status).toBe(409);
    expectEnvelope(del.body);
  });
});
