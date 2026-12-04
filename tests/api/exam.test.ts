/** Exams: server timer, expiry (410 exam.expired), idempotent submit, leaderboard order, maxAttempts. */
import { afterAll, describe, expect, it } from "vitest";
import { closeDb, correctAnswer, cron, db, expectEnvelope, signUp, type Json, type Session } from "./helpers";

afterAll(closeDb);

const EXAM = "english-idioms-basics";

async function allCorrect(questions: Json[]) {
  return Promise.all(questions.map(async (q) => ({ questionId: q.id, ...(await correctAnswer(q.id)) })));
}

async function expireNow(attemptId: string) {
  const p = await db();
  await p.examAttempt.update({ where: { id: attemptId }, data: { expiresAt: new Date(Date.now() - 60_000) } });
}

describe("exam: start, timer, resume", () => {
  it("start → 201 with a server-side timer and no answer key; again → 200 resumed", async () => {
    const s = await signUp({}, "exam-start");
    const a = await s.post(`/api/v1/exams/${EXAM}/attempts`);
    expect(a.status).toBe(201);
    expect(a.body).toMatchObject({ status: "IN_PROGRESS", attemptNumber: 1, resumed: false, result: null });
    const ms = new Date(a.body.expiresAt).getTime() - new Date(a.body.startedAt).getTime();
    expect(ms).toBe(a.body.exam.durationMin * 60_000);
    expect(a.body.remainingSec).toBeGreaterThan(a.body.exam.durationMin * 60 - 10);
    expect(a.body.questions.length).toBe(15);
    expect(JSON.stringify(a.body.questions)).not.toMatch(/isCorrect|matchKey|correctAnswer/);

    const again = await s.post(`/api/v1/exams/${EXAM}/attempts`);
    expect(again.status).toBe(200);
    expect(again.body).toMatchObject({ id: a.body.id, resumed: true });

    const q = a.body.questions[0];
    const save = await s.put(`/api/v1/exam-attempts/${a.body.id}/answers`, { answers: [{ questionId: q.id, ...(await correctAnswer(q.id)) }] });
    expect(save.status).toBe(200);
    expect(save.body).toMatchObject({ saved: 1, answeredCount: 1 });
    // upsert: saving the same question again doesn't add a row
    const save2 = await s.put(`/api/v1/exam-attempts/${a.body.id}/answers`, { answers: [{ questionId: q.id, answerText: "x" }] });
    expect(save2.body.answeredCount).toBe(1);
    const bad = await s.put(`/api/v1/exam-attempts/${a.body.id}/answers`, { answers: [{ questionId: "q_not_in_exam", answerText: "x" }] });
    expect(bad.status).toBe(400);
    expectEnvelope(bad.body);
  });

  it("answers after expiresAt → 410 exam.expired, the attempt is auto-graded as EXPIRED", async () => {
    const s = await signUp({}, "exam-expired");
    const a = await s.post(`/api/v1/exams/${EXAM}/attempts`);
    const q = a.body.questions[0];
    await expireNow(a.body.id);
    const r = await s.put(`/api/v1/exam-attempts/${a.body.id}/answers`, { answers: [{ questionId: q.id, answerText: "x" }] });
    expect(r.status).toBe(410);
    expectEnvelope(r.body);
    expect(r.body.error).toMatchObject({ code: "EXPIRED", messageKey: "exam.expired" });
    const g = await s.get(`/api/v1/exam-attempts/${a.body.id}`);
    expect(g.body.status).toBe("EXPIRED");
    expect(g.body.result).not.toBeNull();
    // still 410 afterwards
    expect((await s.put(`/api/v1/exam-attempts/${a.body.id}/answers`, { answers: [{ questionId: q.id, answerText: "x" }] })).status).toBe(410);
  });

  it("late submit ignores the posted answers and grades as EXPIRED", async () => {
    const s = await signUp({}, "exam-late");
    const a = await s.post(`/api/v1/exams/${EXAM}/attempts`);
    await expireNow(a.body.id);
    const r = await s.post(`/api/v1/exam-attempts/${a.body.id}/submit`, { answers: await allCorrect(a.body.questions) });
    expect(r.status).toBe(200);
    expect(r.body.status).toBe("EXPIRED");
    expect(r.body.result.score).toBe(0);
  });

  it("cron expire-attempts auto-grades stale attempts", async () => {
    const s = await signUp({}, "exam-cron");
    const a = await s.post(`/api/v1/exams/${EXAM}/attempts`);
    await expireNow(a.body.id);
    const c = await cron("expire-attempts");
    expect(c.status).toBe(200);
    const p = await db();
    expect((await p.examAttempt.findUniqueOrThrow({ where: { id: a.body.id } })).status).toBe("EXPIRED");
  });
});

describe("exam: grading, idempotent submit, XP", () => {
  it("all correct → 100%, passed, +⌊100/10⌋+20 XP; submitting again changes nothing", async () => {
    const s = await signUp({}, "exam-pass");
    const a = await s.post(`/api/v1/exams/${EXAM}/attempts`);
    const sub = await s.post(`/api/v1/exam-attempts/${a.body.id}/submit`, { answers: await allCorrect(a.body.questions) });
    expect(sub.status).toBe(200);
    expect(sub.body.status).toBe("SUBMITTED");
    expect(sub.body.result).toMatchObject({ percentage: 100, passed: true, firstPass: true, xpEarned: 30, correctCount: 15 });
    expect(sub.body.result.score).toBe(sub.body.result.totalMarks);
    const xp1 = (await s.get("/api/v1/me")).body.xp.xp;
    expect(xp1).toBe(30);

    const again = await s.post(`/api/v1/exam-attempts/${a.body.id}/submit`, {});
    expect(again.status).toBe(200);
    expect(again.body.result).toMatchObject({ score: sub.body.result.score, xpEarned: 30 });
    expect(again.body.submittedAt).toBe(sub.body.submittedAt);
    expect((await s.get("/api/v1/me")).body.xp.xp).toBe(xp1);

    // second pass: no +20 again
    const b = await s.post(`/api/v1/exams/${EXAM}/attempts`);
    expect(b.status).toBe(201);
    expect(b.body.attemptNumber).toBe(2);
    const sub2 = await s.post(`/api/v1/exam-attempts/${b.body.id}/submit`, { answers: await allCorrect(b.body.questions) });
    expect(sub2.body.result).toMatchObject({ passed: true, firstPass: false, xpEarned: 10 });
  });

  it("empty submit → 0, not passed", async () => {
    const s = await signUp({}, "exam-zero");
    const a = await s.post(`/api/v1/exams/${EXAM}/attempts`);
    const sub = await s.post(`/api/v1/exam-attempts/${a.body.id}/submit`, {});
    expect(sub.body.result).toMatchObject({ score: 0, percentage: 0, passed: false, xpEarned: 0 });
  });
});

describe("exam: leaderboard", () => {
  it("best score per user, ordered by score desc then time asc", async () => {
    const top: Session = await signUp({ name: "Top Scorer" }, "lb-top");
    const low: Session = await signUp({ name: "Low Scorer" }, "lb-low");
    const t = await top.post(`/api/v1/exams/${EXAM}/attempts`);
    await top.post(`/api/v1/exam-attempts/${t.body.id}/submit`, { answers: await allCorrect(t.body.questions) });
    const l = await low.post(`/api/v1/exams/${EXAM}/attempts`);
    await low.post(`/api/v1/exam-attempts/${l.body.id}/submit`, {});
    // a worse second attempt doesn't replace the best one
    const t2 = await top.post(`/api/v1/exams/${EXAM}/attempts`);
    await top.post(`/api/v1/exam-attempts/${t2.body.id}/submit`, {});

    const lbTop = await top.get(`/api/v1/exams/${EXAM}/leaderboard`);
    expect(lbTop.status).toBe(200);
    const items = lbTop.body.items;
    for (let i = 1; i < items.length; i++) {
      expect(items[i].rank).toBe(items[i - 1].rank + 1);
      const ok = items[i - 1].score > items[i].score || (items[i - 1].score === items[i].score && items[i - 1].timeSec <= items[i].timeSec);
      expect(ok, `row ${i} out of order`).toBe(true);
    }
    expect(new Set(items.map((x: Json) => x.userId)).size).toBe(items.length);
    const meTop = lbTop.body.me;
    const meLow = (await low.get(`/api/v1/exams/${EXAM}/leaderboard`)).body.me;
    expect(meTop).toMatchObject({ userId: top.userId, isMe: true, score: meTop.totalMarks, name: "Top S." });
    expect(meLow.score).toBe(0);
    expect(meTop.rank).toBeLessThan(meLow.rank);
  });
});

describe("exam: maxAttempts", () => {
  it("en-bn-bridge-test allows 3 attempts, the 4th → 403 LIMIT_REACHED", async () => {
    const s = await signUp({}, "exam-max");
    for (let i = 1; i <= 3; i++) {
      const a = await s.post("/api/v1/exams/en-bn-bridge-test/attempts");
      expect(a.status).toBe(201);
      expect(a.body.attemptNumber).toBe(i);
      expect((await s.post(`/api/v1/exam-attempts/${a.body.id}/submit`, {})).status).toBe(200);
    }
    const r = await s.post("/api/v1/exams/en-bn-bridge-test/attempts");
    expect(r.status).toBe(403);
    expectEnvelope(r.body);
    expect(r.body.error.code).toBe("LIMIT_REACHED");
  });
});
