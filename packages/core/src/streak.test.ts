import { describe, expect, it } from "vitest";
import { addDays, diffDays, isValidTimeZone, lastDays, localDate, localHour, tzOffsetMinutes, zonedMidnight } from "./dates";
import { dayCounts, effectiveStreak, extendStreak, shouldResetStreak, streakView } from "./streak";

describe("dates / time zones", () => {
  // 18:30 UTC = 00:30 next day in Dhaka (UTC+6) = 14:30 same day in New York (EDT, UTC−4)
  const at = new Date("2026-03-10T18:30:00.000Z");

  it("localDate in Asia/Dhaka vs a western zone", () => {
    expect(localDate(at, "Asia/Dhaka")).toBe("2026-03-11");
    expect(localDate(at, "America/New_York")).toBe("2026-03-10");
    expect(localDate(at, "UTC")).toBe("2026-03-10");
    expect(localDate(at)).toBe("2026-03-11"); // default Dhaka
    expect(localHour(at, "Asia/Dhaka")).toBe(0);
  });

  it("offsets and local midnight", () => {
    expect(tzOffsetMinutes(at, "Asia/Dhaka")).toBe(360);
    expect(tzOffsetMinutes(at, "America/New_York")).toBe(-240);
    expect(zonedMidnight("2026-03-11", "Asia/Dhaka").toISOString()).toBe("2026-03-10T18:00:00.000Z");
    expect(zonedMidnight("2026-07-01", "America/New_York").toISOString()).toBe("2026-07-01T04:00:00.000Z");
    expect(zonedMidnight("2026-01-15", "America/New_York").toISOString()).toBe("2026-01-15T05:00:00.000Z");
  });

  it("an invalid zone falls back to Asia/Dhaka", () => {
    expect(isValidTimeZone("Mars/Olympus")).toBe(false);
    expect(isValidTimeZone("Asia/Dhaka")).toBe(true);
    expect(localDate(at, "Mars/Olympus")).toBe("2026-03-11");
  });

  it("day arithmetic across month/year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(diffDays("2026-02-27", "2026-03-02")).toBe(3);
    expect(lastDays("2026-03-02", 3)).toEqual(["2026-02-28", "2026-03-01", "2026-03-02"]);
  });
});

describe("streak", () => {
  const s0 = { currentStreak: 3, longestStreak: 5, lastActiveOn: "2026-03-10" };

  it("extends on the next day, idempotent on the same day", () => {
    const next = extendStreak(s0, "2026-03-11");
    expect(next).toMatchObject({ currentStreak: 4, longestStreak: 5, lastActiveOn: "2026-03-11", extended: true, bonusXp: 0 });
    expect(extendStreak(next, "2026-03-11")).toMatchObject({ currentStreak: 4, extended: false, bonusXp: 0 });
  });

  it("restarts at 1 after a gap, and from nothing", () => {
    expect(extendStreak(s0, "2026-03-13")).toMatchObject({ currentStreak: 1, longestStreak: 5 });
    expect(extendStreak({ currentStreak: 0, longestStreak: 0, lastActiveOn: null }, "2026-03-13")).toMatchObject({ currentStreak: 1, longestStreak: 1 });
  });

  it("+50 XP every 7th day", () => {
    const six = { currentStreak: 6, longestStreak: 6, lastActiveOn: "2026-03-10" };
    expect(extendStreak(six, "2026-03-11")).toMatchObject({ currentStreak: 7, longestStreak: 7, bonusXp: 50 });
    const thirteen = { currentStreak: 13, longestStreak: 13, lastActiveOn: "2026-03-10" };
    expect(extendStreak(thirteen, "2026-03-11").bonusXp).toBe(50);
  });

  it("the same instant counts as a new day in Dhaka but not in New York", () => {
    const at = new Date("2026-03-10T18:30:00.000Z");
    expect(extendStreak(s0, localDate(at, "Asia/Dhaka"))).toMatchObject({ currentStreak: 4, extended: true });
    expect(extendStreak(s0, localDate(at, "America/New_York"))).toMatchObject({ currentStreak: 3, extended: false });
  });

  it("effective streak survives until the end of the next day", () => {
    expect(effectiveStreak(s0, "2026-03-10")).toBe(3);
    expect(effectiveStreak(s0, "2026-03-11")).toBe(3);
    expect(effectiveStreak(s0, "2026-03-12")).toBe(0);
    expect(effectiveStreak({ ...s0, lastActiveOn: null }, "2026-03-12")).toBe(0);
    expect(shouldResetStreak(s0, "2026-03-11")).toBe(false);
    expect(shouldResetStreak(s0, "2026-03-12")).toBe(true);
    expect(shouldResetStreak({ ...s0, currentStreak: 0 }, "2026-03-20")).toBe(false);
  });

  it("a Dhaka user is reset one calendar day earlier than a New York user at the same instant", () => {
    const at = new Date("2026-03-11T19:00:00.000Z"); // Dhaka: 03-12 01:00, NY: 03-11 15:00
    expect(shouldResetStreak(s0, localDate(at, "Asia/Dhaka"))).toBe(true);
    expect(shouldResetStreak(s0, localDate(at, "America/New_York"))).toBe(false);
  });

  it("streakView flags at-risk", () => {
    expect(streakView(s0, "2026-03-11")).toEqual({ current: 3, longest: 5, todayCounted: false, atRisk: true, lastActiveOn: "2026-03-10" });
    expect(streakView(s0, "2026-03-10").atRisk).toBe(false);
  });

  it("a day counts at the daily goal or with a completed mission day", () => {
    expect(dayCounts(9, 10)).toBe(false);
    expect(dayCounts(10, 10)).toBe(true);
    expect(dayCounts(0, 10, true)).toBe(true);
    expect(dayCounts(1, 0)).toBe(true);
    expect(dayCounts(0, 0)).toBe(false);
  });
});
