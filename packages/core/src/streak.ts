/**
 * Daily streak — docs/PLAN.md §6.5. A day counts when questionsAnswered ≥ dailyGoal or a mission day
 * is completed. Missing a day resets the streak (no freeze in v1). Days are in the user's time zone.
 */
import { addDays, diffDays, type DayStr } from "./dates";
import { XP } from "./xp";

export interface StreakState {
  currentStreak: number;
  longestStreak: number;
  /** last day that counted */
  lastActiveOn: DayStr | null;
}

export interface StreakUpdate extends StreakState {
  /** today was newly counted by this call */
  extended: boolean;
  /** +50 every 7 days */
  bonusXp: number;
}

export function dayCounts(questionsAnswered: number, dailyGoal: number, missionDayCompleted = false): boolean {
  return missionDayCompleted || questionsAnswered >= Math.max(1, dailyGoal);
}

/** Call when `today` has just started counting. Idempotent for the same day. */
export function extendStreak(s: StreakState, today: DayStr): StreakUpdate {
  if (s.lastActiveOn === today) return { ...s, extended: false, bonusXp: 0 };
  const continues = s.lastActiveOn !== null && s.lastActiveOn === addDays(today, -1);
  const currentStreak = continues ? s.currentStreak + 1 : 1;
  const longestStreak = Math.max(s.longestStreak, currentStreak);
  const bonusXp = currentStreak > 0 && currentStreak % 7 === 0 ? XP.streakEvery7 : 0;
  return { currentStreak, longestStreak, lastActiveOn: today, extended: true, bonusXp };
}

/** The streak to display today: it is still alive if the last counted day is today or yesterday. */
export function effectiveStreak(s: StreakState, today: DayStr): number {
  if (!s.lastActiveOn) return 0;
  const gap = diffDays(s.lastActiveOn, today);
  return gap <= 1 ? s.currentStreak : 0;
}

/** Daily job: a streak whose last counted day is before yesterday is reset to 0. */
export function shouldResetStreak(s: StreakState, today: DayStr): boolean {
  return s.currentStreak > 0 && (!s.lastActiveOn || diffDays(s.lastActiveOn, today) > 1);
}

export function streakView(s: StreakState, today: DayStr) {
  const current = effectiveStreak(s, today);
  const todayCounted = s.lastActiveOn === today;
  return { current, longest: s.longestStreak, todayCounted, atRisk: current > 0 && !todayCounted, lastActiveOn: s.lastActiveOn };
}
