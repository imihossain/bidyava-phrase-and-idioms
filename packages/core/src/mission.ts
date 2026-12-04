/**
 * Mission engine — docs/PLAN.md §6.4.
 *  - join: day 1 AVAILABLE, the rest LOCKED, unlocksOn = startDay + (n − 1) in the user's time zone
 *  - each local midnight: an unlocked day that is still AVAILABLE from a previous date → MISSED (missedDays++);
 *    missedDays > graceDays → FAILED; otherwise days whose unlocksOn ≤ today become AVAILABLE.
 *    MISSED days stay playable (catch-up) and become COMPLETED when done.
 *  - every day COMPLETED → mission COMPLETED.
 * `rolloverMission` is idempotent, so it is safe to run lazily on every read as well as from the hourly cron.
 */
import { addDays, diffDays, zonedMidnight, type DayStr } from "./dates";

export type DayStatus = "LOCKED" | "AVAILABLE" | "COMPLETED" | "MISSED";
export type MissionStatus = "ACTIVE" | "COMPLETED" | "FAILED" | "ABANDONED";

export interface PlannedDay {
  dayNumber: number;
  unlocksOn: DayStr;
  status: DayStatus;
}

export function graceDaysFor(durationDays: number): number {
  return durationDays >= 15 ? 2 : 1;
}

export function planUserMissionDays(startDay: DayStr, durationDays: number): PlannedDay[] {
  return Array.from({ length: durationDays }, (_, i) => ({
    dayNumber: i + 1,
    unlocksOn: addDays(startDay, i),
    status: i === 0 ? "AVAILABLE" : "LOCKED",
  }));
}

export interface RolloverResult {
  days: PlannedDay[];
  missedDays: number;
  newlyUnlocked: number[];
  newlyMissed: number[];
  failed: boolean;
  completed: boolean;
  /** highest unlocked day number (1..N) */
  currentDay: number;
}

export function rolloverMission(days: PlannedDay[], today: DayStr, graceDays: number, missedDays = 0): RolloverResult {
  const newlyUnlocked: number[] = [];
  const newlyMissed: number[] = [];
  const next = days
    .slice()
    .sort((a, b) => a.dayNumber - b.dayNumber)
    .map((d) => {
      let status = d.status;
      if (status === "LOCKED" && d.unlocksOn <= today) {
        status = "AVAILABLE";
        newlyUnlocked.push(d.dayNumber);
      }
      if (status === "AVAILABLE" && d.unlocksOn < today) {
        status = "MISSED";
        newlyMissed.push(d.dayNumber);
        const i = newlyUnlocked.indexOf(d.dayNumber);
        if (i >= 0) newlyUnlocked.splice(i, 1);
      }
      return { ...d, status };
    });
  const missed = missedDays + newlyMissed.length;
  const unlocked = next.filter((d) => d.unlocksOn <= today);
  return {
    days: next,
    missedDays: missed,
    newlyUnlocked,
    newlyMissed,
    failed: missed > graceDays,
    completed: next.length > 0 && next.every((d) => d.status === "COMPLETED"),
    currentDay: Math.max(1, Math.min(next.length, unlocked.length ? Math.max(...unlocked.map((d) => d.dayNumber)) : 1)),
  };
}

/** The day to play now: the oldest unlocked day that is not completed (catch-up first). */
export function playableDay<T extends PlannedDay>(days: T[], today: DayStr): (T & { isCatchUp: boolean }) | null {
  const d = days
    .slice()
    .sort((a, b) => a.dayNumber - b.dayNumber)
    .find((x) => (x.status === "AVAILABLE" || x.status === "MISSED") && x.unlocksOn <= today);
  return d ? { ...d, isCatchUp: d.status === "MISSED" } : null;
}

export function nextUnlock(days: PlannedDay[], tz: string): { dayNumber: number; unlocksAt: Date } | null {
  const d = days.slice().sort((a, b) => a.dayNumber - b.dayNumber).find((x) => x.status === "LOCKED");
  return d ? { dayNumber: d.dayNumber, unlocksAt: zonedMidnight(d.unlocksOn, tz) } : null;
}

/** Day index (1-based) for a mission started on `startDay`. */
export function dayNumberOn(startDay: DayStr, today: DayStr): number {
  return diffDays(startDay, today) + 1;
}

export function graceLeft(graceDays: number, missedDays: number): number {
  return Math.max(0, graceDays - missedDays);
}

/** A task is done when progress reaches its target. */
export function taskProgress(current: number, add: number, target: number): { progress: number; completed: boolean } {
  const progress = Math.min(target, Math.max(0, current + add));
  return { progress, completed: progress >= target };
}
