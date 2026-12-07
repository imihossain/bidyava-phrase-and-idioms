/** XP table and level curve — docs/PLAN.md §6.5. */
import type { ConcretePracticeLevel, PracticeLevel } from "./practice";

export const XP = {
  correct: { EASY: 1, MEDIUM: 2, HARD: 3 } as Record<ConcretePracticeLevel, number>,
  reviewCorrect: 2,
  sessionFinish: 5,
  examPassBonus: 20,
  missionDay: 20,
  missionComplete7: 200,
  missionComplete15: 500,
  streakEvery7: 50,
} as const;

/** level = ⌊√(xp / 100)⌋ + 1 */
export function levelFromXp(xp: number): number {
  return Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1;
}

/** XP needed to reach `level` (inverse of levelFromXp): 100·(level−1)² */
export function xpForLevel(level: number): number {
  return 100 * Math.max(0, level - 1) ** 2;
}

export interface XpLevelInfo {
  xp: number;
  level: number;
  levelStartXp: number;
  nextLevelXp: number;
  progress: number;
}

export function xpLevelInfo(xp: number): XpLevelInfo {
  const level = levelFromXp(xp);
  const levelStartXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const progress = Math.min(1, Math.max(0, (xp - levelStartXp) / (nextLevelXp - levelStartXp)));
  return { xp, level, levelStartXp, nextLevelXp, progress: Math.round(progress * 1000) / 1000 };
}

/** XP for one correct practice answer. Review mode (level null) gives +2. */
export function practiceAnswerXp(level: PracticeLevel | null | undefined, isCorrect: boolean): number {
  if (!isCorrect) return 0;
  if (!level || level === "AUTO") return XP.reviewCorrect;
  return XP.correct[level];
}

/** +⌊score% / 10⌋, +20 if passed for the first time. */
export function examXp(percentage: number, passed: boolean, firstPass: boolean): number {
  return Math.floor(Math.max(0, percentage) / 10) + (passed && firstPass ? XP.examPassBonus : 0);
}

export function missionCompleteXp(durationDays: number, configured?: number | null): number {
  if (configured != null && configured > 0) return configured;
  return durationDays >= 15 ? XP.missionComplete15 : XP.missionComplete7;
}
