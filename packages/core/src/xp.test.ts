import { describe, expect, it } from "vitest";
import { XP, examXp, levelFromXp, missionCompleteXp, practiceAnswerXp, xpForLevel, xpLevelInfo } from "./xp";

describe("level formula: ⌊√(xp/100)⌋ + 1", () => {
  it.each([
    [0, 1],
    [99, 1],
    [100, 2],
    [399, 2],
    [400, 3],
    [899, 3],
    [900, 4],
    [10_000, 11],
    [-50, 1],
  ])("xp %i → level %i", (xp, level) => expect(levelFromXp(xp)).toBe(level));

  it("xpForLevel is the inverse", () => {
    for (let l = 1; l < 30; l++) {
      expect(levelFromXp(xpForLevel(l))).toBe(l);
      if (l > 1) expect(levelFromXp(xpForLevel(l) - 1)).toBe(l - 1);
    }
  });

  it("xpLevelInfo progress", () => {
    expect(xpLevelInfo(250)).toEqual({ xp: 250, level: 2, levelStartXp: 100, nextLevelXp: 400, progress: 0.5 });
  });
});

describe("XP rules", () => {
  it("practice: EASY 1, MEDIUM 2, HARD 3, review 2, wrong 0", () => {
    expect(practiceAnswerXp("EASY", true)).toBe(1);
    expect(practiceAnswerXp("MEDIUM", true)).toBe(2);
    expect(practiceAnswerXp("HARD", true)).toBe(3);
    expect(practiceAnswerXp(null, true)).toBe(2);
    expect(practiceAnswerXp("HARD", false)).toBe(0);
  });
  it("exam: ⌊pct/10⌋ + 20 on the first pass only", () => {
    expect(examXp(85, true, true)).toBe(28);
    expect(examXp(85, true, false)).toBe(8);
    expect(examXp(40, false, true)).toBe(4);
  });
  it("mission completion: 7-day 200, 15-day 500, configured wins", () => {
    expect(missionCompleteXp(7)).toBe(200);
    expect(missionCompleteXp(15)).toBe(500);
    expect(missionCompleteXp(7, 300)).toBe(300);
    expect(missionCompleteXp(15, 0)).toBe(500);
    expect(XP.streakEvery7).toBe(50);
  });
});
