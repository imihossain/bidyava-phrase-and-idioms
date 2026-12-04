/**
 * Question auto-generation — docs/PLAN.md §6.2.
 *
 * | Type        | Prompt                               | Correct    | Distractors                                        |
 * | MCQ_MEANING | item text                            | meaningBn  | 3 meanings, same lang (+ category + difficulty)    |
 * | MCQ_REVERSE | meaningBn                            | item text  | 3 other items' text                                |
 * | FILL_BLANK  | example with the idiom blanked out   | the phrase | (chips: 3 other items' text; typed = text match)   |
 * | TRUE_FALSE  | “X” means Y                          | true/false | —                                                  |
 * | MATCH       | 4 items + 4 meanings                 | matchKey   | —                                                  |
 * plus MIXED bridge questions: BN idiom → pick the English equivalent (and back), stored as MCQ_REVERSE
 * whose `lang` is the answer language (≠ the item's lang).
 *
 * Pure and deterministic for a given seed.
 */
import { MATCH_RIGHT_OFFSET, type QuestionType } from "./grading";
import { hashString, seededRng, shuffle, type Rng } from "./random";
import type { Difficulty } from "./practice";
import type { Lang } from "./track";

export const BLANK = "_____";
export const ALL_QUESTION_TYPES: QuestionType[] = ["MCQ_MEANING", "MCQ_REVERSE", "FILL_BLANK", "TRUE_FALSE", "MATCH"];

export interface GenItem {
  id: string;
  lang: Lang;
  text: string;
  meaningEn: string;
  meaningBn: string;
  categoryId: string | null;
  difficulty: Difficulty;
  examples: { sentence: string }[];
  /** ids of cross-language equivalents */
  equivalentIds?: string[];
}

export interface GenOption {
  text: string;
  isCorrect: boolean;
  matchKey: string | null;
  sortOrder: number;
}

export interface GenQuestion {
  /** stable key (item + type [+ variant]) used to skip duplicates */
  key: string;
  itemId: string | null;
  type: QuestionType;
  lang: Lang;
  prompt: string;
  correctAnswer: string | null;
  explanation: string;
  difficulty: Difficulty;
  options: GenOption[];
  bridge: boolean;
}

const TF_LABELS: Record<Lang, [string, string]> = { EN: ["True", "False"], BN: ["সত্য", "মিথ্যা"] };

function explain(item: GenItem): string {
  return `${item.text} — ${item.meaningBn} (${item.meaningEn})`;
}

/** Rank pool items by closeness to `item`: same category & difficulty > same category > same difficulty > rest. */
function closest(item: GenItem, pool: GenItem[], n: number, rng: Rng, uniqueBy: (x: GenItem) => string): GenItem[] {
  const score = (x: GenItem) =>
    (x.categoryId && x.categoryId === item.categoryId ? 2 : 0) + (x.difficulty === item.difficulty ? 1 : 0);
  const candidates = shuffle(
    pool.filter((x) => x.id !== item.id && x.lang === item.lang),
    rng,
  ).sort((a, b) => score(b) - score(a));
  const out: GenItem[] = [];
  const used = new Set([uniqueBy(item)]);
  for (const c of candidates) {
    const k = uniqueBy(c);
    if (used.has(k)) continue;
    used.add(k);
    out.push(c);
    if (out.length >= n) break;
  }
  return out;
}

function mcq(correct: string, wrong: string[], rng: Rng): GenOption[] {
  return shuffle([correct, ...wrong], rng).map((text, i) => ({ text, isCorrect: text === correct, matchKey: null, sortOrder: i }));
}

/**
 * Blank out the idiom in a sentence. Tries the full text, then shorter word-suffixes (≥ 2 words), so
 * "Break the ice" still blanks "the ice" in "He broke the ice". Returns null when nothing matches.
 */
export function blankOut(sentence: string, text: string): { prompt: string; answer: string } | null {
  const words = text.replace(/[.!?।]+$/u, "").trim().split(/\s+/);
  const minWords = words.length === 1 ? 1 : 2;
  for (let start = 0; words.length - start >= minWords; start++) {
    const phrase = words.slice(start).join(" ");
    const idx = sentence.toLocaleLowerCase().indexOf(phrase.toLocaleLowerCase());
    if (idx >= 0) {
      const answer = sentence.slice(idx, idx + phrase.length);
      return { prompt: sentence.slice(0, idx) + BLANK + sentence.slice(idx + phrase.length), answer };
    }
  }
  return null;
}

export function generateForItem(item: GenItem, pool: GenItem[], types: QuestionType[], seed = "v1"): GenQuestion[] {
  const rng = seededRng(`${seed}:${item.id}`);
  const out: GenQuestion[] = [];
  const base = { itemId: item.id, lang: item.lang, difficulty: item.difficulty, explanation: explain(item), bridge: false };

  if (types.includes("MCQ_MEANING")) {
    const wrong = closest(item, pool, 3, rng, (x) => x.meaningBn).map((x) => x.meaningBn);
    if (wrong.length >= 2)
      out.push({ ...base, key: `${item.id}:MCQ_MEANING`, type: "MCQ_MEANING", prompt: item.text, correctAnswer: null, options: mcq(item.meaningBn, wrong, rng) });
  }
  if (types.includes("MCQ_REVERSE")) {
    const wrong = closest(item, pool, 3, rng, (x) => x.text).map((x) => x.text);
    if (wrong.length >= 2)
      out.push({ ...base, key: `${item.id}:MCQ_REVERSE`, type: "MCQ_REVERSE", prompt: item.meaningBn, correctAnswer: null, options: mcq(item.text, wrong, rng) });
  }
  if (types.includes("FILL_BLANK")) {
    const blanked = item.examples.map((e) => blankOut(e.sentence, item.text)).find(Boolean);
    if (blanked) {
      const wrong = closest(item, pool, 3, rng, (x) => x.text).map((x) => x.text);
      out.push({
        ...base,
        key: `${item.id}:FILL_BLANK`,
        type: "FILL_BLANK",
        prompt: blanked.prompt,
        correctAnswer: blanked.answer,
        options: mcq(blanked.answer, wrong, rng),
      });
    }
  }
  if (types.includes("TRUE_FALSE")) {
    const isTrue = hashString(`${seed}:tf:${item.id}`) % 2 === 0;
    const other = closest(item, pool, 1, rng, (x) => x.meaningBn)[0];
    const useTrue = isTrue || !other;
    const meaning = useTrue ? (item.lang === "EN" ? item.meaningEn : item.meaningBn) : item.lang === "EN" ? other.meaningEn : other.meaningBn;
    const prompt = item.lang === "EN" ? `“${item.text}” means “${meaning}”.` : `“${item.text}” — এর অর্থ “${meaning}”।`;
    const [t, f] = TF_LABELS[item.lang];
    out.push({
      ...base,
      key: `${item.id}:TRUE_FALSE`,
      type: "TRUE_FALSE",
      prompt,
      correctAnswer: null,
      options: [
        { text: t, isCorrect: useTrue, matchKey: null, sortOrder: 0 },
        { text: f, isCorrect: !useTrue, matchKey: null, sortOrder: 1 },
      ],
    });
  }
  return out;
}

/** One MATCH question from 4 items of the same language (left = text, right = meaningBn). */
export function generateMatch(items: GenItem[], seed = "v1"): GenQuestion | null {
  if (items.length < 3) return null;
  const group = items.slice(0, 4);
  const rng = seededRng(`${seed}:match:${group.map((g) => g.id).join(",")}`);
  const lang = group[0].lang;
  const options: GenOption[] = [];
  group.forEach((it, i) => options.push({ text: it.text, isCorrect: false, matchKey: `k${i + 1}`, sortOrder: i }));
  shuffle(group, rng).forEach((it, i) => {
    const k = group.indexOf(it) + 1;
    options.push({ text: it.meaningBn, isCorrect: false, matchKey: `k${k}`, sortOrder: MATCH_RIGHT_OFFSET + i });
  });
  const order: Difficulty[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];
  const difficulty = group.map((g) => g.difficulty).sort((a, b) => order.indexOf(b) - order.indexOf(a))[0];
  return {
    key: `match:${group.map((g) => g.id).sort().join(",")}`,
    itemId: group[0].id,
    type: "MATCH",
    lang,
    prompt: lang === "EN" ? "Match each idiom with its meaning" : "বাগধারার সঙ্গে অর্থ মেলাও",
    correctAnswer: null,
    explanation: group.map((g) => `${g.text} = ${g.meaningBn}`).join(" · "),
    difficulty,
    options,
    bridge: false,
  };
}

/** MIXED bridge: show `item`, pick its equivalent in the other language. */
export function generateBridge(item: GenItem, equivalent: GenItem, pool: GenItem[], seed = "v1"): GenQuestion | null {
  const rng = seededRng(`${seed}:bridge:${item.id}:${equivalent.id}`);
  const wrong = closest(equivalent, pool, 3, rng, (x) => x.text).map((x) => x.text);
  if (wrong.length < 2) return null;
  return {
    key: `${item.id}:BRIDGE:${equivalent.id}`,
    itemId: item.id,
    type: "MCQ_REVERSE",
    lang: equivalent.lang,
    prompt: item.text,
    correctAnswer: null,
    explanation: `${item.text} = ${item.meaningBn} — ঠিক যেমন ${equivalent.text} (${equivalent.meaningEn}).`,
    difficulty: item.difficulty,
    options: mcq(equivalent.text, wrong, rng),
    bridge: true,
  };
}

/**
 * Generate questions for `items`, drawing distractors from `pool` (defaults to `items`).
 * MATCH questions are built from groups of 4 items of the same language (category first).
 */
export function generateQuestions(
  items: GenItem[],
  opts: { types?: QuestionType[]; pool?: GenItem[]; seed?: string; bridges?: boolean } = {},
): GenQuestion[] {
  const types = opts.types ?? ALL_QUESTION_TYPES;
  const pool = opts.pool ?? items;
  const seed = opts.seed ?? "v1";
  const byId = new Map(pool.map((p) => [p.id, p]));
  const out: GenQuestion[] = [];
  for (const it of items) {
    out.push(...generateForItem(it, pool, types, seed));
    if (opts.bridges !== false && types.includes("MCQ_REVERSE")) {
      for (const eqId of it.equivalentIds ?? []) {
        const eq = byId.get(eqId);
        if (eq && eq.lang !== it.lang) {
          const b = generateBridge(it, eq, pool, seed);
          if (b) out.push(b);
        }
      }
    }
  }
  if (types.includes("MATCH")) {
    for (const lang of ["EN", "BN"] as Lang[]) {
      const sameLang = items
        .filter((i) => i.lang === lang)
        .sort((a, b) => (a.categoryId ?? "").localeCompare(b.categoryId ?? "") || a.id.localeCompare(b.id));
      for (let i = 0; i + 4 <= sameLang.length; i += 4) {
        const m = generateMatch(sameLang.slice(i, i + 4), seed);
        if (m) out.push(m);
      }
    }
  }
  return out;
}
