/** Practice: start → answer → finish updates XP, streak, DailyActivity and SM-2 progress. */
import { afterAll, describe, expect, it } from "vitest";
import { closeDb, correctAnswer, db, expectEnvelope, signUp, wrongAnswer } from "./helpers";

afterAll(closeDb);

async function activity(userId: string) {
  const p = await db();
  return p.dailyActivity.findMany({ where: { userId } });
}

describe("practice: quiz session", () => {
  it("start → correct answers → finish: XP, streak, DailyActivity, SM-2", async () => {
    const s = await signUp({ dailyGoal: 1 }, "practice");
    const start = await s.post("/api/v1/practice/sessions", { mode: "QUIZ", track: "ENGLISH", level: "EASY", count: 3 });
    expect(start.status).toBe(201);
    expect(start.body).toMatchObject({ mode: "QUIZ", track: "ENGLISH", level: "EASY", xpPerCorrect: 1 });
    const qs = start.body.questions;
    expect(qs.length).toBe(3);
    // the learner never gets the answer key
    expect(JSON.stringify(qs)).not.toMatch(/isCorrect|matchKey|correctAnswer/);

    let xp = 0;
    for (const q of qs) {
      const r = await s.post(`/api/v1/practice/sessions/${start.body.sessionId}/answers`, { questionId: q.id, timeMs: 4000, ...(await correctAnswer(q.id)) });
      expect(r.status).toBe(200);
      expect(r.body.isCorrect).toBe(true);
      expect(r.body.xpEarned).toBe(1);
      expect(r.body.srs).toMatchObject({ status: "LEARNING", repetitions: 1, intervalDays: 1 });
      xp += r.body.xpEarned;
    }

    // goal (1) reached on the first answer → streak 1, counted today
    const me = await s.get("/api/v1/me");
    expect(me.body.streak).toMatchObject({ current: 1, longest: 1, todayCounted: true });

    const fin = await s.post(`/api/v1/practice/sessions/${start.body.sessionId}/finish`);
    expect(fin.status).toBe(200);
    expect(fin.body).toMatchObject({ total: 3, answered: 3, correct: 3, accuracy: 100, finishBonusXp: 5, xpEarned: xp + 5 });
    expect(fin.body.xp.xp).toBe(xp + 5);
    expect(fin.body.streak.current).toBe(1);
    expect(fin.body.goal).toMatchObject({ target: 1, answered: 3, correct: 3, done: true });

    // DB state
    const p = await db();
    const acts = await activity(s.userId);
    expect(acts).toHaveLength(1);
    expect(acts[0]).toMatchObject({ questionsAnswered: 3, correctAnswers: 3, xp: xp + 5 });
    const progress = await p.userItemProgress.findMany({ where: { userId: s.userId } });
    expect(progress.length).toBeGreaterThanOrEqual(1);
    for (const row of progress) {
      expect(row.status).toBe("LEARNING");
      expect(row.dueAt!.getTime()).toBeGreaterThan(Date.now());
    }
    const events = await p.xpEvent.aggregate({ where: { userId: s.userId }, _sum: { amount: true } });
    const user = await p.user.findUniqueOrThrow({ where: { id: s.userId } });
    expect(user.xp).toBe(xp + 5);
    expect(events._sum.amount).toBe(user.xp); // ledger matches the cached total
    expect(user.currentStreak).toBe(1);

    // finishing twice is harmless
    const again = await s.post(`/api/v1/practice/sessions/${start.body.sessionId}/finish`);
    expect(again.status).toBe(200);
    expect((await s.get("/api/v1/me")).body.xp.xp).toBe(xp + 5);

    // answering after finish → 409
    const late = await s.post(`/api/v1/practice/sessions/${start.body.sessionId}/answers`, { questionId: qs[0].id, answerText: "x" });
    expect(late.status).toBe(409);
    expectEnvelope(late.body);
  });

  it("wrong answer: no XP, SM-2 resets, goal not reached → no streak", async () => {
    const s = await signUp({ dailyGoal: 10 }, "practice-wrong");
    const start = await s.post("/api/v1/practice/sessions", { mode: "QUIZ", track: "ENGLISH", level: "MEDIUM", count: 2 });
    expect(start.status).toBe(201);
    expect(start.body.xpPerCorrect).toBe(2);
    const q = start.body.questions[0];
    const r = await s.post(`/api/v1/practice/sessions/${start.body.sessionId}/answers`, { questionId: q.id, ...(await wrongAnswer(q.id)) });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ isCorrect: false, xpEarned: 0 });
    expect(r.body.srs).toMatchObject({ status: "LEARNING", repetitions: 0, intervalDays: 1 });
    // the right answer is revealed after answering
    expect(r.body.correctOptionId ?? r.body.correctAnswer ?? r.body.correctMatches).toBeTruthy();

    const q2 = start.body.questions[1];
    const r2 = await s.post(`/api/v1/practice/sessions/${start.body.sessionId}/answers`, { questionId: q2.id, ...(await correctAnswer(q2.id)) });
    expect(r2.body.xpEarned).toBe(2); // MEDIUM = +2

    const me = await s.get("/api/v1/me");
    expect(me.body.streak.current).toBe(0);
    expect(me.body.practiceLevel).toBe("MEDIUM"); // last pick is saved
    const acts = await activity(s.userId);
    expect(acts[0]).toMatchObject({ questionsAnswered: 2, correctAnswers: 1 });
  });

  it("rejects duplicate answers (409) and questions from outside the session (400)", async () => {
    const s = await signUp({}, "practice-dup");
    const start = await s.post("/api/v1/practice/sessions", { mode: "QUIZ", track: "BANGLA", level: "EASY", count: 2 });
    expect(start.status).toBe(201);
    const q = start.body.questions[0];
    const path = `/api/v1/practice/sessions/${start.body.sessionId}/answers`;
    expect((await s.post(path, { questionId: q.id, ...(await correctAnswer(q.id)) })).status).toBe(200);
    const dup = await s.post(path, { questionId: q.id, ...(await correctAnswer(q.id)) });
    expect(dup.status).toBe(409);
    expectEnvelope(dup.body);
    const other = await s.post(path, { questionId: "q_not_in_session", answerText: "x" });
    expect(other.status).toBe(400);
    expectEnvelope(other.body);
  });

  it("REVIEW with nothing due → 409; MISSION without a task → 400", async () => {
    const s = await signUp({}, "practice-review");
    const r = await s.post("/api/v1/practice/sessions", { mode: "REVIEW" });
    expect(r.status).toBe(409);
    expectEnvelope(r.body);
    const m = await s.post("/api/v1/practice/sessions", { mode: "MISSION" });
    expect(m.status).toBe(400);
    expectEnvelope(m.body);
  });

  it("FLASHCARD: cards carry the back; a GOOD rating moves the item to LEARNING", async () => {
    const s = await signUp({}, "practice-card");
    const start = await s.post("/api/v1/practice/sessions", { mode: "FLASHCARD", track: "ENGLISH", level: "EASY", count: 2 });
    expect(start.status).toBe(201);
    const q = start.body.questions[0];
    expect(q.card).toBeTruthy();
    const r = await s.post(`/api/v1/practice/sessions/${start.body.sessionId}/answers`, { questionId: q.id, rating: "GOOD", timeMs: 2000 });
    expect(r.status).toBe(200);
    expect(r.body.srs.status).toBe("LEARNING");
    const p = await db();
    const row = await p.userItemProgress.findUnique({ where: { userId_itemId: { userId: s.userId, itemId: q.card.item.id } } });
    expect(row?.status).toBe("LEARNING");
  });

  it("MIXED track interleaves EN and BN", async () => {
    const s = await signUp({}, "practice-mixed");
    const start = await s.post("/api/v1/practice/sessions", { mode: "QUIZ", track: "MIXED", level: "EASY", count: 6 });
    expect(start.status).toBe(201);
    const langs = new Set(start.body.questions.map((q: { lang: string }) => q.lang));
    expect(langs).toEqual(new Set(["EN", "BN"]));
  });
});

describe("library: learned + bookmark", () => {
  it("learned moves NEW → LEARNING and bumps DailyActivity.itemsLearned; bookmark toggles", async () => {
    const s = await signUp({}, "library");
    const items = await s.get("/api/v1/items?track=ENGLISH&limit=1");
    expect(items.status).toBe(200);
    const id = items.body.items[0].id;
    const l = await s.post(`/api/v1/items/${id}/learned`, {});
    expect(l.status).toBe(200);
    expect(l.body).toMatchObject({ itemId: id, status: "LEARNING", missionTask: null });
    // second time: no double count
    await s.post(`/api/v1/items/${id}/learned`, {});
    expect((await activity(s.userId))[0].itemsLearned).toBe(1);
    // reset to NEW
    expect((await s.post(`/api/v1/items/${id}/learned`, { learned: false })).body.status).toBe("NEW");

    const b1 = await s.post(`/api/v1/items/${id}/bookmark`, {});
    expect(b1.status).toBe(200);
    const b2 = await s.post(`/api/v1/items/${id}/bookmark`, {});
    expect(b2.status).toBe(200);
    const p = await db();
    const row = await p.userItemProgress.findUnique({ where: { userId_itemId: { userId: s.userId, itemId: id } } });
    expect(row?.bookmarked).toBe(false); // toggled twice
    await s.post(`/api/v1/items/${id}/bookmark`, { bookmarked: true });
    expect((await p.userItemProgress.findUnique({ where: { userId_itemId: { userId: s.userId, itemId: id } } }))?.bookmarked).toBe(true);
  });
});
