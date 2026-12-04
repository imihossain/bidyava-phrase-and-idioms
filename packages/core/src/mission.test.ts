import { describe, expect, it } from "vitest";
import { dayNumberOn, graceDaysFor, graceLeft, nextUnlock, planUserMissionDays, playableDay, rolloverMission, taskProgress, type PlannedDay } from "./mission";

const START = "2026-05-01";

describe("mission plan + unlock", () => {
  it("day 1 AVAILABLE on join, later days LOCKED with unlocksOn = start + n − 1", () => {
    const days = planUserMissionDays(START, 3);
    expect(days).toEqual([
      { dayNumber: 1, unlocksOn: "2026-05-01", status: "AVAILABLE" },
      { dayNumber: 2, unlocksOn: "2026-05-02", status: "LOCKED" },
      { dayNumber: 3, unlocksOn: "2026-05-03", status: "LOCKED" },
    ]);
  });

  it("grace days: 1 for 7-day, 2 for 15-day missions", () => {
    expect(graceDaysFor(7)).toBe(1);
    expect(graceDaysFor(14)).toBe(1);
    expect(graceDaysFor(15)).toBe(2);
    expect(graceLeft(2, 1)).toBe(1);
    expect(graceLeft(1, 3)).toBe(0);
  });

  it("nothing changes on the join day", () => {
    const r = rolloverMission(planUserMissionDays(START, 3), START, 1);
    expect(r).toMatchObject({ newlyUnlocked: [], newlyMissed: [], missedDays: 0, failed: false, currentDay: 1 });
  });

  it("next day unlocks at local midnight (Dhaka)", () => {
    const days = planUserMissionDays(START, 3);
    days[0].status = "COMPLETED";
    const r = rolloverMission(days, "2026-05-02", 1);
    expect(r.newlyUnlocked).toEqual([2]);
    expect(r.newlyMissed).toEqual([]);
    expect(r.days.map((d) => d.status)).toEqual(["COMPLETED", "AVAILABLE", "LOCKED"]);
    expect(r.currentDay).toBe(2);
    expect(nextUnlock(r.days, "Asia/Dhaka")).toEqual({ dayNumber: 3, unlocksAt: new Date("2026-05-02T18:00:00.000Z") });
  });

  it("an unfinished day becomes MISSED, uses a grace day, stays playable as catch-up", () => {
    const r = rolloverMission(planUserMissionDays(START, 3), "2026-05-02", 1);
    expect(r.newlyMissed).toEqual([1]);
    expect(r.newlyUnlocked).toEqual([2]);
    expect(r.missedDays).toBe(1);
    expect(r.failed).toBe(false);
    const p = playableDay(r.days, "2026-05-02");
    expect(p).toMatchObject({ dayNumber: 1, status: "MISSED", isCatchUp: true });
  });

  it("missing more days than the grace allows → FAILED", () => {
    const r = rolloverMission(planUserMissionDays(START, 7), "2026-05-03", 1);
    expect(r.newlyMissed).toEqual([1, 2]);
    expect(r.newlyUnlocked).toEqual([3]);
    expect(r.missedDays).toBe(2);
    expect(r.failed).toBe(true);
  });

  it("a 15-day mission survives two missed days and fails on the third", () => {
    expect(rolloverMission(planUserMissionDays(START, 15), "2026-05-03", 2).failed).toBe(false);
    expect(rolloverMission(planUserMissionDays(START, 15), "2026-05-04", 2).failed).toBe(true);
  });

  it("counts previously missed days", () => {
    const days: PlannedDay[] = [
      { dayNumber: 1, unlocksOn: "2026-05-01", status: "MISSED" },
      { dayNumber: 2, unlocksOn: "2026-05-02", status: "COMPLETED" },
      { dayNumber: 3, unlocksOn: "2026-05-03", status: "AVAILABLE" },
      { dayNumber: 4, unlocksOn: "2026-05-04", status: "LOCKED" },
    ];
    const r = rolloverMission(days, "2026-05-04", 1, 1);
    expect(r.newlyMissed).toEqual([3]);
    expect(r.missedDays).toBe(2);
    expect(r.failed).toBe(true);
  });

  it("rollover is idempotent", () => {
    const r1 = rolloverMission(planUserMissionDays(START, 7), "2026-05-02", 1);
    const r2 = rolloverMission(r1.days, "2026-05-02", 1, r1.missedDays);
    expect(r2.newlyMissed).toEqual([]);
    expect(r2.newlyUnlocked).toEqual([]);
    expect(r2.missedDays).toBe(1);
    expect(r2.days).toEqual(r1.days);
  });

  it("completed when every day is COMPLETED", () => {
    const days = planUserMissionDays(START, 2).map((d) => ({ ...d, status: "COMPLETED" as const }));
    expect(rolloverMission(days, "2026-05-10", 1).completed).toBe(true);
  });

  it("playableDay: oldest unlocked unfinished day; null when nothing is playable", () => {
    const days: PlannedDay[] = [
      { dayNumber: 1, unlocksOn: "2026-05-01", status: "COMPLETED" },
      { dayNumber: 2, unlocksOn: "2026-05-02", status: "AVAILABLE" },
      { dayNumber: 3, unlocksOn: "2026-05-03", status: "LOCKED" },
    ];
    expect(playableDay(days, "2026-05-02")).toMatchObject({ dayNumber: 2, isCatchUp: false });
    expect(playableDay([{ ...days[0] }, { ...days[1], status: "COMPLETED" }, days[2]], "2026-05-02")).toBeNull();
  });

  it("dayNumberOn + taskProgress", () => {
    expect(dayNumberOn(START, "2026-05-07")).toBe(7);
    expect(taskProgress(3, 4, 5)).toEqual({ progress: 5, completed: true });
    expect(taskProgress(0, 1, 5)).toEqual({ progress: 1, completed: false });
    expect(taskProgress(2, -5, 5)).toEqual({ progress: 0, completed: false });
  });
});
