import { describe, expect, it } from "vitest";
import { MIN_EASE, SRS_DEFAULT, nextEase, previewIntervals, quizQuality, ratingToQuality, review } from "./srs";

const NOW = new Date("2026-03-01T10:00:00.000Z");
const DAY = 86_400_000;

describe("SM-2 review()", () => {
  it("first good answer → interval 1, reps 1, LEARNING, ease unchanged for q=4", () => {
    const r = review(SRS_DEFAULT, 4, NOW);
    expect(r).toMatchObject({ intervalDays: 1, repetitions: 1, status: "LEARNING", easeFactor: 2.5 });
    expect(r.dueAt.getTime()).toBe(NOW.getTime() + DAY);
  });

  it("interval goes 1 → 3 → round(interval × ease)", () => {
    const a = review(SRS_DEFAULT, 4, NOW);
    const b = review(a, 4, NOW);
    expect(b).toMatchObject({ intervalDays: 3, repetitions: 2, status: "REVIEW" });
    const c = review(b, 4, NOW);
    expect(c).toMatchObject({ intervalDays: 8, repetitions: 3 }); // round(3 × 2.5) = 8
    const d = review(c, 4, NOW);
    expect(d.intervalDays).toBe(20); // round(8 × 2.5)
    expect(d.dueAt.getTime()).toBe(NOW.getTime() + 20 * DAY);
  });

  it("multiplies by the ease before this review (not the updated one)", () => {
    const r = review({ easeFactor: 2.0, intervalDays: 10, repetitions: 3, status: "REVIEW" }, 5, NOW);
    expect(r.intervalDays).toBe(20);
    expect(r.easeFactor).toBe(2.1);
  });

  it("q < 3 resets repetitions and sets interval to 1 (LEARNING)", () => {
    const s = { easeFactor: 2.5, intervalDays: 30, repetitions: 6, status: "MASTERED" as const };
    for (const q of [0, 1, 2]) {
      const r = review(s, q, NOW);
      expect(r).toMatchObject({ repetitions: 0, intervalDays: 1, status: "LEARNING" });
    }
  });

  it("q = 3 still counts as a pass", () => {
    const r = review({ easeFactor: 2.5, intervalDays: 3, repetitions: 2, status: "REVIEW" }, 3, NOW);
    expect(r.repetitions).toBe(3);
    expect(r.intervalDays).toBe(8);
  });

  it("ease formula: max(1.3, ease + 0.1 − (5−q)(0.08 + (5−q)·0.02)), 3 decimals", () => {
    expect(nextEase(2.5, 5)).toBe(2.6);
    expect(nextEase(2.5, 4)).toBe(2.5);
    expect(nextEase(2.5, 3)).toBe(2.36);
    expect(nextEase(2.5, 1)).toBe(1.96);
    expect(nextEase(2.5, 0)).toBe(1.7);
  });

  it("ease never drops below 1.3", () => {
    expect(MIN_EASE).toBe(1.3);
    expect(nextEase(1.3, 0)).toBe(1.3);
    expect(nextEase(1.4, 1)).toBe(1.3);
    let s = { ...SRS_DEFAULT };
    for (let i = 0; i < 20; i++) s = review(s, 1, NOW);
    expect(s.easeFactor).toBe(1.3);
  });

  it("MASTERED needs repetitions ≥ 5 AND interval ≥ 21", () => {
    const m = review({ easeFactor: 2.5, intervalDays: 10, repetitions: 4, status: "REVIEW" }, 4, NOW);
    expect(m).toMatchObject({ repetitions: 5, intervalDays: 25, status: "MASTERED" });
    const notYet = review({ easeFactor: 2.5, intervalDays: 5, repetitions: 4, status: "REVIEW" }, 4, NOW);
    expect(notYet).toMatchObject({ repetitions: 5, intervalDays: 13, status: "REVIEW" });
    const fewReps = review({ easeFactor: 2.5, intervalDays: 30, repetitions: 3, status: "REVIEW" }, 4, NOW);
    expect(fewReps.status).toBe("REVIEW");
  });

  it("quality mapping for flashcards and quizzes", () => {
    expect(ratingToQuality("AGAIN")).toBe(1);
    expect(ratingToQuality("HARD")).toBe(3);
    expect(ratingToQuality("GOOD")).toBe(4);
    expect(ratingToQuality("EASY")).toBe(5);
    expect(quizQuality(false, 1000)).toBe(1);
    expect(quizQuality(true, 3000)).toBe(5);
    expect(quizQuality(true, 8000)).toBe(5);
    expect(quizQuality(true, 8001)).toBe(4);
    expect(quizQuality(true, null)).toBe(4);
  });

  it("previewIntervals for a new card", () => {
    expect(previewIntervals()).toEqual({ AGAIN: 1, HARD: 1, GOOD: 1, EASY: 1 });
    expect(previewIntervals({ easeFactor: 2.5, intervalDays: 3, repetitions: 2, status: "REVIEW" })).toEqual({ AGAIN: 1, HARD: 8, GOOD: 8, EASY: 8 });
  });
});
