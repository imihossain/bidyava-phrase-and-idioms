import { describe, expect, it } from "vitest";
import type { GradableOption } from "./grading";
import { LEVEL_RULES, REVIEW_RULE, accuracy, buildPracticeSet, chooseQuestion, computeAdaptiveLevel, hintFor, interleaveByLang, levelForDifficulty, presentOptions, ruleFor, stepPracticeLevel, type Candidate } from "./practice";
import { seededRng } from "./random";

const opt = (id: string, isCorrect = false, sortOrder = 0, matchKey: string | null = null): GradableOption => ({ id, text: `t-${id}`, isCorrect, matchKey, sortOrder });

describe("practice level rules (PLAN §6.1)", () => {
  it("EASY: 3 options, hint always, no timer, +1 XP, beginner items", () => {
    expect(LEVEL_RULES.EASY).toMatchObject({ optionCount: 3, hint: "ALWAYS", timerSec: null, xpPerCorrect: 1, difficulties: ["BEGINNER"] });
  });
  it("MEDIUM: 4 options, hint after a wrong answer, no timer, +2 XP", () => {
    expect(LEVEL_RULES.MEDIUM).toMatchObject({ optionCount: 4, hint: "AFTER_WRONG", timerSec: null, xpPerCorrect: 2, difficulties: ["BEGINNER", "INTERMEDIATE"] });
  });
  it("HARD: 4 close options, no hint, 20 s timer, +3 XP, typed fill-blank, no true/false", () => {
    expect(LEVEL_RULES.HARD).toMatchObject({
      optionCount: 4,
      hint: "NEVER",
      timerSec: 20,
      xpPerCorrect: 3,
      difficulties: ["INTERMEDIATE", "ADVANCED"],
      closeDistractors: true,
      fillBlankChips: false,
    });
    expect(LEVEL_RULES.HARD.typeWeights.TRUE_FALSE).toBe(0);
  });
  it("review mode: all difficulties, +2 XP, no level", () => {
    expect(REVIEW_RULE.xpPerCorrect).toBe(2);
    expect(REVIEW_RULE.difficulties).toEqual(["BEGINNER", "INTERMEDIATE", "ADVANCED"]);
    expect(ruleFor("REVIEW", "HARD")).toBe(REVIEW_RULE);
    expect(ruleFor("QUIZ", "HARD")).toBe(LEVEL_RULES.HARD);
    expect(levelForDifficulty("BEGINNER")).toBe("EASY");
    expect(levelForDifficulty("INTERMEDIATE")).toBe("MEDIUM");
    expect(levelForDifficulty("ADVANCED")).toBe("HARD");
  });
});

describe("presentOptions", () => {
  const mcq = { type: "MCQ_MEANING" as const, options: [opt("c", true, 0), opt("w1", false, 1), opt("w2", false, 2), opt("w3", false, 3)] };

  it("trims to the level's option count and always keeps the correct one", () => {
    for (let seed = 0; seed < 50; seed++) {
      const easy = presentOptions(mcq, { optionCount: LEVEL_RULES.EASY.optionCount }, seededRng(seed));
      expect(easy.options).toHaveLength(3);
      expect(easy.options.map((o) => o.id)).toContain("c");
      expect(new Set(easy.options.map((o) => o.id)).size).toBe(3);
    }
    const medium = presentOptions(mcq, { optionCount: 4 }, seededRng(1));
    expect(medium.options.map((o) => o.id).sort()).toEqual(["c", "w1", "w2", "w3"]);
  });

  it("never leaks isCorrect", () => {
    const p = presentOptions(mcq, { optionCount: null });
    for (const o of p.options) expect(Object.keys(o).sort()).toEqual(["id", "text"]);
  });

  it("TRUE_FALSE keeps True/False order", () => {
    const tf = { type: "TRUE_FALSE" as const, options: [opt("f", false, 1), opt("t", true, 0)] };
    expect(presentOptions(tf, { optionCount: 3 }).options.map((o) => o.id)).toEqual(["t", "f"]);
  });

  it("MATCH is split into left/right columns", () => {
    const m = {
      type: "MATCH" as const,
      options: [opt("l1", false, 0, "k1"), opt("l2", false, 1, "k2"), opt("r1", false, 100, "k1"), opt("r2", false, 101, "k2")],
    };
    const p = presentOptions(m, { optionCount: 3 });
    expect(p.options).toEqual([]);
    expect(p.match!.left.map((o) => o.id).sort()).toEqual(["l1", "l2"]);
    expect(p.match!.right.map((o) => o.id).sort()).toEqual(["r1", "r2"]);
  });

  it("FILL_BLANK without chips (HARD) shows no options", () => {
    const fb = { type: "FILL_BLANK" as const, options: [opt("c", true), opt("w")] };
    expect(presentOptions(fb, { optionCount: 4, fillBlankChips: false })).toEqual({ options: [], match: null });
    expect(presentOptions(fb, { optionCount: 4, fillBlankChips: true }).options).toHaveLength(2);
  });
});

describe("hints", () => {
  it("ALWAYS / AFTER_WRONG / NEVER", () => {
    expect(hintFor("ALWAYS", "অর্থ", "question")).toBe("অর্থ");
    expect(hintFor("AFTER_WRONG", "অর্থ", "question")).toBeNull();
    expect(hintFor("AFTER_WRONG", "অর্থ", "feedback")).toBe("অর্থ");
    expect(hintFor("NEVER", "অর্থ", "feedback")).toBeNull();
    expect(hintFor("ALWAYS", null, "question")).toBeNull();
  });
});

describe("chooseQuestion", () => {
  it("HARD never picks TRUE_FALSE", () => {
    const avail = [
      { id: "tf", type: "TRUE_FALSE" as const },
      { id: "mm", type: "MCQ_MEANING" as const },
    ];
    for (let s = 0; s < 200; s++) {
      expect(chooseQuestion(avail, { mode: "QUIZ", level: "HARD", track: "ENGLISH" }, seededRng(s))!.id).toBe("mm");
    }
  });
  it("bridge questions only for MIXED; FLASHCARD prefers MCQ_MEANING", () => {
    const avail = [
      { id: "b", type: "MCQ_REVERSE" as const, bridge: true },
      { id: "r", type: "MCQ_REVERSE" as const },
    ];
    for (let s = 0; s < 100; s++) expect(chooseQuestion(avail, { mode: "QUIZ", level: "MEDIUM", track: "ENGLISH" }, seededRng(s))!.id).toBe("r");
    const picks = new Set(Array.from({ length: 100 }, (_, s) => chooseQuestion(avail, { mode: "QUIZ", level: "MEDIUM", track: "MIXED" }, seededRng(s))!.id));
    expect(picks.has("b")).toBe(true);
    expect(chooseQuestion([...avail, { id: "m", type: "MCQ_MEANING" }], { mode: "FLASHCARD", level: null, track: "MIXED" })!.id).toBe("m");
    expect(chooseQuestion([], { mode: "QUIZ", level: "EASY", track: "MIXED" })).toBeNull();
  });
});

describe("buildPracticeSet", () => {
  const c = (id: string, lang: "EN" | "BN" = "EN"): Candidate => ({ itemId: id, lang });

  it("due items first, then fresh, then extra; unique", () => {
    const set = buildPracticeSet({ mode: "QUIZ", track: "ENGLISH", count: 4, due: [c("d1"), c("d2")], fresh: [c("d1"), c("f1")], extra: [c("x1"), c("x2")] });
    expect(set.map((x) => x.itemId)).toEqual(["d1", "d2", "f1", "x1"]);
  });
  it("REVIEW uses due items only", () => {
    const set = buildPracticeSet({ mode: "REVIEW", track: "ENGLISH", count: 10, due: [c("d1")], fresh: [c("f1")], extra: [c("x1")] });
    expect(set.map((x) => x.itemId)).toEqual(["d1"]);
  });
  it("filters by the track's language", () => {
    const set = buildPracticeSet({ mode: "QUIZ", track: "BANGLA", count: 10, due: [c("e1"), c("b1", "BN")], fresh: [c("b2", "BN")] });
    expect(set.map((x) => x.itemId)).toEqual(["b1", "b2"]);
  });
  it("MIXED is about 50/50 and interleaved EN/BN", () => {
    const fresh = [c("e1"), c("e2"), c("e3"), c("e4"), c("e5"), c("e6"), c("b1", "BN"), c("b2", "BN"), c("b3", "BN"), c("b4", "BN")];
    const set = buildPracticeSet({ mode: "QUIZ", track: "MIXED", count: 6, due: [], fresh });
    expect(set).toHaveLength(6);
    expect(set.filter((x) => x.lang === "EN")).toHaveLength(3);
    expect(set.map((x) => x.lang)).toEqual(["EN", "BN", "EN", "BN", "EN", "BN"]);
  });
  it("MIXED tops up from one language when the other runs out", () => {
    const set = buildPracticeSet({ mode: "QUIZ", track: "MIXED", count: 4, due: [], fresh: [c("e1"), c("e2"), c("e3"), c("b1", "BN")] });
    expect(set.map((x) => x.itemId).sort()).toEqual(["b1", "e1", "e2", "e3"]);
  });
  it("interleaveByLang keeps each language's order", () => {
    expect(interleaveByLang([c("e1"), c("e2"), c("b1", "BN"), c("b2", "BN")]).map((x) => x.itemId)).toEqual(["e1", "b1", "e2", "b2"]);
  });
  it("accuracy", () => {
    expect(accuracy(2, 3)).toBe(67);
    expect(accuracy(0, 0)).toBe(0);
  });
});

describe("AUTO adaptive level", () => {
  it("starts at MEDIUM", () => {
    expect(computeAdaptiveLevel([])).toBe("MEDIUM");
  });
  it("upgrades after 2 correct in a row and caps at HARD", () => {
    expect(computeAdaptiveLevel([true])).toBe("MEDIUM");
    expect(computeAdaptiveLevel([true, true])).toBe("HARD");
    expect(computeAdaptiveLevel([true, true, true, true])).toBe("HARD");
  });
  it("downgrades on 1 wrong and floors at EASY", () => {
    expect(computeAdaptiveLevel([false])).toBe("EASY");
    expect(computeAdaptiveLevel([false, false])).toBe("EASY");
    expect(computeAdaptiveLevel([true, true, false])).toBe("MEDIUM");
  });
  it("resets streak on wrong answer before upgrading again", () => {
    expect(computeAdaptiveLevel([true, false, true])).toBe("EASY");
    expect(computeAdaptiveLevel([true, false, true, true])).toBe("MEDIUM");
  });
  it("stepPracticeLevel clamps within EASY..HARD", () => {
    expect(stepPracticeLevel("EASY", -1)).toBe("EASY");
    expect(stepPracticeLevel("EASY", 1)).toBe("MEDIUM");
    expect(stepPracticeLevel("HARD", 1)).toBe("HARD");
  });
});
