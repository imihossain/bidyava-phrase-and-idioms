/** Question generation from items (same five types as the API's generator). */
import type { PracticeLevel, QuestionType } from "../types";
import { ITEM_BY_SLUG, ITEMS, type SeedItem } from "./data";
import { shuffle, type StoredQuestion } from "./store";

export const INSTR: Record<QuestionType | "EQUIV", [string, string]> = {
  MCQ_MEANING: ["What does it mean?", "এর মানে কী?"],
  MCQ_REVERSE: ["Which one has this meaning?", "কোনটার মানে এটা?"],
  FILL_BLANK: ["Complete the sentence", "বাক্যটা পূরণ করো"],
  TRUE_FALSE: ["True or false?", "ঠিক না ভুল?"],
  MATCH: ["Match the pairs", "জোড়া মেলাও"],
  EQUIV: ["Pick the English equivalent", "ইংলিশ জোড়াটা বেছে নাও"],
};

const norm = (s: string) => s.toLowerCase().replace(/[.,!?;:’'"“”—-]/g, " ").replace(/\s+/g, " ").trim();
export const answersMatch = (a: string, b: string) => norm(a) === norm(b);

const tail = (it: SeedItem) => {
  const w = it.text.replace(/[,]/g, "").split(/\s+/);
  return w.length > 1 ? w.slice(1).join(" ") : w[0];
};

function distractors(it: SeedItem, n: number, r: () => number, sameLang = true) {
  const pool = ITEMS.filter((x) => x.id !== it.id && (!sameLang || x.lang === it.lang) && !it.eq.includes(x.slug));
  // prefer the same category for "close" options
  const close = shuffle(pool.filter((x) => x.category === it.category), r);
  const rest = shuffle(pool.filter((x) => x.category !== it.category), r);
  return [...close, ...rest].slice(0, n);
}

export type GenOpts = { level: PracticeLevel | null; flash?: boolean; hint?: boolean };

export function genQuestion(it: SeedItem, type: QuestionType, r: () => number, o: GenOpts): StoredQuestion {
  const nOpts = o.level === "EASY" ? 3 : 4;
  const hint = o.hint ? it.meaningBn : null;
  const base = { lang: it.lang, hint, marks: 1 };
  const id = `q-${it.id}-${type}`;
  const explanation = `${it.text} = ${it.meaningBn} (${it.meaningEn})`;

  if (o.flash) {
    return {
      pub: { id: `q-${it.id}-FLASH`, type: "MCQ_MEANING", ...base, instructionEn: "Flip & recall", instructionBn: "উল্টে দেখো", prompt: it.text, options: [], match: null, hint: null },
      key: { correctOptionId: null, correctAnswer: it.meaningBn, correctMatches: null, itemId: it.id, explanation },
      difficulty: it.difficulty, itemIds: [it.id], flash: true,
    };
  }

  if (type === "MCQ_MEANING") {
    const opts = shuffle([it, ...distractors(it, nOpts - 1, r)], r).map((x) => ({ id: `o-${x.id}`, text: x.meaningBn }));
    return {
      pub: { id, type, ...base, instructionEn: INSTR.MCQ_MEANING[0], instructionBn: INSTR.MCQ_MEANING[1], prompt: it.text, options: opts, match: null },
      key: { correctOptionId: `o-${it.id}`, correctAnswer: it.meaningBn, correctMatches: null, itemId: it.id, explanation },
      difficulty: it.difficulty, itemIds: [it.id], flash: false,
    };
  }

  if (type === "MCQ_REVERSE") {
    // Bangla item with an English equivalent → "Pick the English equivalent" (the Mixed bridge question).
    const eq = it.lang === "BN" ? it.eq.map((s) => ITEM_BY_SLUG.get(s)).find((x) => x?.lang === "EN") : undefined;
    if (eq) {
      const opts = shuffle([eq, ...distractors(eq, nOpts - 1, r)], r).map((x) => ({ id: `o-${x.id}`, text: x.text }));
      return {
        pub: { id: `q-${it.id}-EQUIV`, type, ...base, lang: "BN", instructionEn: INSTR.EQUIV[0], instructionBn: INSTR.EQUIV[1], prompt: it.text, options: opts, match: null },
        key: { correctOptionId: `o-${eq.id}`, correctAnswer: eq.text, correctMatches: null, itemId: it.id, explanation: `${it.text} = ${it.meaningBn} — just like “${eq.text}”.` },
        difficulty: it.difficulty, itemIds: [it.id], flash: false,
      };
    }
    const opts = shuffle([it, ...distractors(it, nOpts - 1, r)], r).map((x) => ({ id: `o-${x.id}`, text: x.text }));
    return {
      pub: { id, type, ...base, hint: null, instructionEn: INSTR.MCQ_REVERSE[0], instructionBn: INSTR.MCQ_REVERSE[1], prompt: it.meaningBn, options: opts, match: null },
      key: { correctOptionId: `o-${it.id}`, correctAnswer: it.text, correctMatches: null, itemId: it.id, explanation },
      difficulty: it.difficulty, itemIds: [it.id], flash: false,
    };
  }

  if (type === "FILL_BLANK") {
    const t = tail(it);
    const idx = it.example.toLowerCase().indexOf(t.toLowerCase());
    const prompt = idx >= 0 ? `${it.example.slice(0, idx)}_____${it.example.slice(idx + t.length)}` : `${it.text.split(/\s+/)[0]} _____`;
    const chips = shuffle([t, ...distractors(it, nOpts, r).map(tail)], r).map((x, i) => ({ id: `w-${i}-${x}`, text: x }));
    const correct = chips.find((c) => c.text === t)!;
    return {
      pub: { id, type, ...base, hint: hint ?? (o.level === "HARD" ? null : it.meaningBn), instructionEn: INSTR.FILL_BLANK[0], instructionBn: INSTR.FILL_BLANK[1], prompt, options: chips, match: null },
      key: { correctOptionId: correct.id, correctAnswer: t, correctMatches: null, itemId: it.id, explanation: `${it.example} — ${it.translation}` },
      difficulty: it.difficulty, itemIds: [it.id], flash: false,
    };
  }

  if (type === "TRUE_FALSE") {
    const truthy = r() > 0.5;
    const shown = truthy ? it : distractors(it, 1, r)[0];
    const opts = [{ id: "tf-true", text: it.lang === "BN" ? "ঠিক" : "True" }, { id: "tf-false", text: it.lang === "BN" ? "ভুল" : "False" }];
    return {
      pub: { id, type, ...base, hint: null, instructionEn: INSTR.TRUE_FALSE[0], instructionBn: INSTR.TRUE_FALSE[1], prompt: `“${it.text}” = ${shown.meaningBn}`, options: opts, match: null },
      key: { correctOptionId: truthy ? "tf-true" : "tf-false", correctAnswer: truthy ? opts[0].text : opts[1].text, correctMatches: null, itemId: it.id, explanation },
      difficulty: it.difficulty, itemIds: [it.id], flash: false,
    };
  }

  throw new Error("MATCH uses genMatch");
}

export function genMatch(items: SeedItem[], r: () => number): StoredQuestion {
  const left = items.map((x) => ({ id: `l-${x.id}`, text: x.text }));
  const right = shuffle(items.map((x) => ({ id: `r-${x.id}`, text: x.meaningBn })), r);
  return {
    pub: {
      id: `q-m-${items.map((x) => x.id).join("-")}`, type: "MATCH", lang: items[0].lang, instructionEn: INSTR.MATCH[0], instructionBn: INSTR.MATCH[1],
      prompt: "Tap an idiom, then its Bangla meaning", options: [], match: { left, right }, hint: null, marks: 1,
    },
    key: { correctOptionId: null, correctAnswer: null, correctMatches: items.map((x) => ({ leftId: `l-${x.id}`, rightId: `r-${x.id}` })), itemId: null, explanation: null },
    difficulty: items[0].difficulty, itemIds: items.map((x) => x.id), flash: false,
  };
}

/** Build a question list: rotate the five types; MATCH eats 4 items. */
export function buildQuiz(items: SeedItem[], count: number, r: () => number, o: GenOpts & { types?: QuestionType[] }): StoredQuestion[] {
  const types: QuestionType[] = o.types ?? ["MCQ_MEANING", "MCQ_REVERSE", "FILL_BLANK", "MCQ_MEANING", "TRUE_FALSE", "MCQ_REVERSE", "MATCH"];
  const out: StoredQuestion[] = [];
  let i = 0;
  let k = 0;
  while (out.length < count && i < items.length) {
    const t = types[k++ % types.length];
    if (t === "MATCH") {
      const group = items.slice(i, i + 4);
      if (group.length === 4 && new Set(group.map((g) => g.lang)).size === 1) { out.push(genMatch(group, r)); i += 4; continue; }
      continue;
    }
    out.push(genQuestion(items[i++], t, r, o));
  }
  return out;
}
