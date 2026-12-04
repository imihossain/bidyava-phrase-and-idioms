import { describe, expect, it } from "vitest";
import { BLANK, blankOut, generateBridge, generateForItem, generateMatch, generateQuestions, type GenItem } from "./questions";

function item(id: string, over: Partial<GenItem> = {}): GenItem {
  return {
    id,
    lang: "EN",
    text: `Idiom ${id}`,
    meaningEn: `meaning ${id}`,
    meaningBn: `অর্থ ${id}`,
    categoryId: "cat-a",
    difficulty: "BEGINNER",
    examples: [{ sentence: `They said idiom ${id} yesterday.` }],
    ...over,
  };
}

const target = item("t", { text: "Break the ice", examples: [{ sentence: "He broke the ice with a joke." }] });
const sameCatSameDiff = [item("a1"), item("a2"), item("a3")];
const sameCatOtherDiff = [item("a4", { difficulty: "ADVANCED" })];
const otherCat = [item("b1", { categoryId: "cat-b" }), item("b2", { categoryId: "cat-b", difficulty: "ADVANCED" })];
const bangla = [item("bn1", { lang: "BN", text: "অকালকুষ্মাণ্ড", meaningBn: "অপদার্থ" }), item("bn2", { lang: "BN", text: "আদায় কাঁচকলায়", meaningBn: "শত্রুতা" }), item("bn3", { lang: "BN", text: "ইঁচড়ে পাকা", meaningBn: "অকালপক্ব" }), item("bn4", { lang: "BN", text: "উলুবনে মুক্তা ছড়ানো", meaningBn: "অপাত্রে দান" })];
const pool = [target, ...sameCatSameDiff, ...sameCatOtherDiff, ...otherCat, ...bangla];

describe("generateForItem", () => {
  const qs = generateForItem(target, pool, ["MCQ_MEANING", "MCQ_REVERSE", "FILL_BLANK", "TRUE_FALSE"]);
  const byType = Object.fromEntries(qs.map((q) => [q.type, q]));

  it("makes one question per requested type", () => {
    expect(Object.keys(byType).sort()).toEqual(["FILL_BLANK", "MCQ_MEANING", "MCQ_REVERSE", "TRUE_FALSE"]);
    for (const q of qs) expect(q).toMatchObject({ itemId: "t", lang: "EN", bridge: false });
  });

  it("MCQ_MEANING: correct answer present exactly once, no duplicate options, 4 options", () => {
    const q = byType.MCQ_MEANING;
    expect(q.prompt).toBe("Break the ice");
    expect(q.options).toHaveLength(4);
    expect(q.options.filter((o) => o.isCorrect)).toEqual([expect.objectContaining({ text: target.meaningBn })]);
    expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
  });

  it("distractors come from the same language and prefer the same category + difficulty", () => {
    const wrong = byType.MCQ_MEANING.options.filter((o) => !o.isCorrect).map((o) => o.text).sort();
    expect(wrong).toEqual(sameCatSameDiff.map((x) => x.meaningBn).sort());
    const enTexts = new Set(pool.filter((p) => p.lang === "EN").map((p) => p.text));
    for (const o of byType.MCQ_REVERSE.options) expect(enTexts.has(o.text)).toBe(true);
  });

  it("falls back to the same category, then the same difficulty", () => {
    const small = [target, item("a4", { difficulty: "ADVANCED" }), item("b1", { categoryId: "cat-b" }), item("b2", { categoryId: "cat-b", difficulty: "ADVANCED" }), item("c9", { categoryId: "cat-c", difficulty: "ADVANCED" })];
    const q = generateForItem(target, small, ["MCQ_MEANING"])[0];
    const wrong = q.options.filter((o) => !o.isCorrect).map((o) => o.text).sort();
    expect(wrong).toHaveLength(3);
    expect(wrong).toContain("অর্থ a4"); // same category
    expect(wrong).toContain("অর্থ b1"); // same difficulty
    expect(wrong.some((t) => t === "অর্থ b2" || t === "অর্থ c9")).toBe(true);
  });

  it("skips items whose meaning duplicates the correct answer", () => {
    const dupes = [target, item("d1", { meaningBn: target.meaningBn }), item("d2"), item("d3"), item("d4", { meaningBn: "অর্থ d3" })];
    const q = generateForItem(target, dupes, ["MCQ_MEANING"])[0];
    expect(q.options.filter((o) => o.text === target.meaningBn)).toHaveLength(1);
    expect(new Set(q.options.map((o) => o.text)).size).toBe(q.options.length);
    expect(q.options).toHaveLength(3); // only d2 and d3 are usable
  });

  it("needs at least 2 distractors for MCQ", () => {
    expect(generateForItem(target, [target, item("x")], ["MCQ_MEANING", "MCQ_REVERSE"])).toEqual([]);
  });

  it("FILL_BLANK blanks the idiom in the example and keeps the inflected answer", () => {
    const q = byType.FILL_BLANK;
    expect(q.prompt).toBe(`He broke ${BLANK} with a joke.`);
    expect(q.correctAnswer).toBe("the ice");
    expect(q.options.filter((o) => o.isCorrect)).toHaveLength(1);
  });

  it("TRUE_FALSE has True/False with exactly one correct", () => {
    const q = byType.TRUE_FALSE;
    expect(q.options.map((o) => o.text)).toEqual(["True", "False"]);
    expect(q.options.filter((o) => o.isCorrect)).toHaveLength(1);
  });

  it("is deterministic for a seed", () => {
    expect(generateForItem(target, pool, ["MCQ_MEANING"], "s1")).toEqual(generateForItem(target, pool, ["MCQ_MEANING"], "s1"));
  });

  it("Bangla items use Bangla distractors only", () => {
    const q = generateForItem(bangla[0], pool, ["MCQ_REVERSE", "TRUE_FALSE"]);
    const rev = q.find((x) => x.type === "MCQ_REVERSE")!;
    expect(rev.lang).toBe("BN");
    const bnTexts = new Set(bangla.map((b) => b.text));
    for (const o of rev.options) expect(bnTexts.has(o.text)).toBe(true);
    expect(q.find((x) => x.type === "TRUE_FALSE")!.options.map((o) => o.text)).toEqual(["সত্য", "মিথ্যা"]);
  });
});

describe("blankOut", () => {
  it("full phrase, suffix fallback, no match", () => {
    expect(blankOut("Let's call it a day now.", "Call it a day")).toEqual({ prompt: `Let's ${BLANK} now.`, answer: "call it a day" });
    expect(blankOut("She spilled the beans.", "Spill the beans")).toEqual({ prompt: `She spilled ${BLANK}.`, answer: "the beans" });
    expect(blankOut("Nothing here.", "Break a leg")).toBeNull();
  });
});

describe("generateMatch / generateBridge / generateQuestions", () => {
  it("MATCH: 4 left (text) + 4 right (meaning, sortOrder ≥ 100), paired by matchKey", () => {
    const q = generateMatch(bangla)!;
    const left = q.options.filter((o) => o.sortOrder < 100);
    const right = q.options.filter((o) => o.sortOrder >= 100);
    expect(left).toHaveLength(4);
    expect(right).toHaveLength(4);
    for (const l of left) {
      const it = bangla.find((b) => b.text === l.text)!;
      expect(right.find((r) => r.matchKey === l.matchKey)!.text).toBe(it.meaningBn);
    }
    expect(generateMatch(bangla.slice(0, 2))).toBeNull();
  });

  it("bridge: stored as MCQ_REVERSE in the equivalent's language", () => {
    const q = generateBridge(target, bangla[0], pool)!;
    expect(q).toMatchObject({ type: "MCQ_REVERSE", lang: "BN", bridge: true, prompt: "Break the ice" });
    expect(q.options.find((o) => o.isCorrect)!.text).toBe(bangla[0].text);
    const bnTexts = new Set(bangla.map((b) => b.text));
    for (const o of q.options) expect(bnTexts.has(o.text)).toBe(true);
  });

  it("generateQuestions adds bridges and one MATCH per group of 4 per language", () => {
    const withEq = { ...target, equivalentIds: ["bn1"] };
    const items = [withEq, ...sameCatSameDiff, ...bangla];
    const qs = generateQuestions(items, { pool: [withEq, ...pool.slice(1)] });
    expect(qs.filter((q) => q.type === "MATCH").map((q) => q.lang).sort()).toEqual(["BN", "EN"]);
    expect(qs.filter((q) => q.bridge)).toHaveLength(1);
    expect(new Set(qs.map((q) => q.key)).size).toBe(qs.length);
    for (const q of qs.filter((x) => x.type !== "MATCH")) {
      expect(q.options.filter((o) => o.isCorrect)).toHaveLength(1);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(q.options.length);
    }
  });
});
