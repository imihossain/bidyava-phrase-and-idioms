/**
 * SM-2 (simplified) — docs/PLAN.md §6.1.
 *  quality: wrong = 1, hard = 3, good = 4, easy = 5 (quiz: correct & fast = 5, correct = 4, wrong = 1)
 *  q < 3 → repetitions = 0, interval = 1 day, LEARNING
 *  else  → interval 1 → 3 → round(interval × ease), repetitions++
 *  ease  = max(1.3, ease + 0.1 − (5−q)(0.08 + (5−q)·0.02))
 *  MASTERED once repetitions ≥ 5 and interval ≥ 21 days
 */
export type Mastery = "NEW" | "LEARNING" | "REVIEW" | "MASTERED";
export type Quality = 1 | 2 | 3 | 4 | 5;
export type FlashRating = "AGAIN" | "HARD" | "GOOD" | "EASY";

export interface SrsState {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  status: Mastery;
}

export interface SrsResult extends SrsState {
  dueAt: Date;
}

export const SRS_DEFAULT: SrsState = { easeFactor: 2.5, intervalDays: 0, repetitions: 0, status: "NEW" };
export const MIN_EASE = 1.3;
export const MASTERED_REPS = 5;
export const MASTERED_INTERVAL = 21;
/** a correct quiz answer faster than this counts as "easy" (q = 5) */
export const FAST_ANSWER_MS = 8000;

const DAY_MS = 86_400_000;

export function nextEase(ease: number, q: number): number {
  const d = 5 - q;
  const e = ease + 0.1 - d * (0.08 + d * 0.02);
  return Math.max(MIN_EASE, Math.round(e * 1000) / 1000);
}

export function review(state: SrsState = SRS_DEFAULT, quality: Quality | number, now: Date = new Date()): SrsResult {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  const easeFactor = nextEase(state.easeFactor || SRS_DEFAULT.easeFactor, q);
  let intervalDays: number;
  let repetitions: number;
  let status: Mastery;
  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
    status = "LEARNING";
  } else {
    if (state.repetitions <= 0) intervalDays = 1;
    else if (state.repetitions === 1) intervalDays = 3;
    else intervalDays = Math.max(1, Math.round(Math.max(1, state.intervalDays) * state.easeFactor));
    repetitions = state.repetitions + 1;
    status = repetitions >= MASTERED_REPS && intervalDays >= MASTERED_INTERVAL ? "MASTERED" : repetitions >= 2 ? "REVIEW" : "LEARNING";
  }
  return { easeFactor, intervalDays, repetitions, status, dueAt: new Date(now.getTime() + intervalDays * DAY_MS) };
}

export function ratingToQuality(r: FlashRating): Quality {
  return ({ AGAIN: 1, HARD: 3, GOOD: 4, EASY: 5 } as const)[r];
}

export function quizQuality(isCorrect: boolean, timeMs?: number | null): Quality {
  if (!isCorrect) return 1;
  return timeMs != null && timeMs > 0 && timeMs <= FAST_ANSWER_MS ? 5 : 4;
}

/** Preview of the next interval per rating (flashcard buttons "1d / 2d / 4d / 9d"). */
export function previewIntervals(state: SrsState = SRS_DEFAULT): Record<FlashRating, number> {
  const now = new Date(0);
  return {
    AGAIN: review(state, 1, now).intervalDays,
    HARD: review(state, 3, now).intervalDays,
    GOOD: review(state, 4, now).intervalDays,
    EASY: review(state, 5, now).intervalDays,
  };
}
