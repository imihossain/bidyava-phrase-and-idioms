/**
 * Practice levels, practice-set builder and question presentation — docs/PLAN.md §6.1.
 */
import { MATCH_RIGHT_OFFSET, type GradableOption, type QuestionType } from "./grading";
import { pickWeighted, shuffle, type Rng } from "./random";
import type { Lang, Track } from "./track";
import { trackLangs } from "./track";

export type ConcretePracticeLevel = "EASY" | "MEDIUM" | "HARD";
export type PracticeLevel = ConcretePracticeLevel | "AUTO";
export type PracticeMode = "FLASHCARD" | "QUIZ" | "REVIEW" | "MISSION";
export type Difficulty = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
export type HintPolicy = "ALWAYS" | "AFTER_WRONG" | "NEVER";

export interface LevelRule {
  difficulties: Difficulty[];
  optionCount: number;
  hint: HintPolicy;
  timerSec: number | null;
  xpPerCorrect: number;
  /** HARD: keep the distractors that are closest (same category + difficulty) */
  closeDistractors: boolean;
  /** FILL_BLANK shows word-bank chips (false = type the answer) */
  fillBlankChips: boolean;
  typeWeights: Record<QuestionType, number>;
}

export const LEVEL_RULES: Record<ConcretePracticeLevel, LevelRule> = {
  EASY: {
    difficulties: ["BEGINNER"],
    optionCount: 3,
    hint: "ALWAYS",
    timerSec: null,
    xpPerCorrect: 1,
    closeDistractors: false,
    fillBlankChips: true,
    typeWeights: { MCQ_MEANING: 5, TRUE_FALSE: 3, MCQ_REVERSE: 1, FILL_BLANK: 1, MATCH: 1 },
  },
  MEDIUM: {
    difficulties: ["BEGINNER", "INTERMEDIATE"],
    optionCount: 4,
    hint: "AFTER_WRONG",
    timerSec: null,
    xpPerCorrect: 2,
    closeDistractors: false,
    fillBlankChips: true,
    typeWeights: { MCQ_MEANING: 4, MCQ_REVERSE: 2, FILL_BLANK: 2, TRUE_FALSE: 1, MATCH: 1 },
  },
  HARD: {
    difficulties: ["INTERMEDIATE", "ADVANCED"],
    optionCount: 4,
    hint: "NEVER",
    timerSec: 20,
    xpPerCorrect: 3,
    closeDistractors: true,
    fillBlankChips: false,
    typeWeights: { MCQ_REVERSE: 4, FILL_BLANK: 4, MCQ_MEANING: 2, MATCH: 1, TRUE_FALSE: 0 },
  },
};

/** Review mode: no level, due items only, +2 XP, hint after a miss. */
export const REVIEW_RULE: LevelRule = {
  ...LEVEL_RULES.MEDIUM,
  difficulties: ["BEGINNER", "INTERMEDIATE", "ADVANCED"],
  xpPerCorrect: 2,
};

export const DEFAULT_PRACTICE_LEVEL: PracticeLevel = "MEDIUM";

/** Mission tasks use the mission's own difficulty. */
export function levelForDifficulty(d: Difficulty): ConcretePracticeLevel {
  return d === "BEGINNER" ? "EASY" : d === "INTERMEDIATE" ? "MEDIUM" : "HARD";
}

const LEVEL_ORDER: readonly ConcretePracticeLevel[] = ["EASY", "MEDIUM", "HARD"];

export function stepPracticeLevel(level: ConcretePracticeLevel, delta: -1 | 1): ConcretePracticeLevel {
  const idx = LEVEL_ORDER.indexOf(level);
  const nextIdx = Math.max(0, Math.min(LEVEL_ORDER.length - 1, idx + delta));
  return LEVEL_ORDER[nextIdx];
}

/**
 * Adaptive AUTO level progression:
 * - Starts at MEDIUM.
 * - 2 correct answers in a row upgrades (EASY -> MEDIUM -> HARD) and resets the streak.
 * - 1 wrong answer downgrades (HARD -> MEDIUM -> EASY) and resets the streak.
 */
export function computeAdaptiveLevel(answers: readonly boolean[], start: ConcretePracticeLevel = "MEDIUM"): ConcretePracticeLevel {
  let level: ConcretePracticeLevel = start;
  let streak = 0;
  for (const ok of answers) {
    if (ok) {
      streak += 1;
      if (streak >= 2) {
        level = stepPracticeLevel(level, 1);
        streak = 0;
      }
    } else {
      streak = 0;
      level = stepPracticeLevel(level, -1);
    }
  }
  return level;
}

export function ruleFor(mode: PracticeMode, level: PracticeLevel | null | undefined): LevelRule {
  if (mode === "REVIEW" || !level) return REVIEW_RULE;
  if (level === "AUTO") return LEVEL_RULES.MEDIUM;
  return LEVEL_RULES[level];
}

// ---------------------------------------------------------------------------
// Practice set
// ---------------------------------------------------------------------------

export interface Candidate {
  itemId: string;
  lang: Lang;
}

/** Alternate EN/BN while keeping each language's own order (MIXED track). */
export function interleaveByLang<T extends { lang: Lang }>(list: readonly T[]): T[] {
  const en = list.filter((x) => x.lang === "EN");
  const bn = list.filter((x) => x.lang === "BN");
  const out: T[] = [];
  const startEn = list.length === 0 || list[0].lang === "EN";
  let i = 0;
  let j = 0;
  while (i < en.length || j < bn.length) {
    const takeEn = (out.length % 2 === 0) === startEn;
    if ((takeEn && i < en.length) || j >= bn.length) out.push(en[i++]);
    else out.push(bn[j++]);
  }
  return out;
}

export interface PracticeSetInput {
  mode: PracticeMode;
  track: Track;
  count: number;
  /** items with dueAt ≤ now, oldest due first */
  due: Candidate[];
  /** never-seen items of the right difficulty, in preferred order */
  fresh: Candidate[];
  /** seen-but-not-due items, used only to top up when there is not enough due + new */
  extra?: Candidate[];
}

/**
 * Due items first, then new items until `count` is reached (REVIEW: due only).
 * MIXED alternates EN/BN within the picked set. Items are unique.
 */
export function buildPracticeSet(input: PracticeSetInput): Candidate[] {
  const langs = new Set(trackLangs(input.track));
  const seen = new Set<string>();
  const take = (src: Candidate[] | undefined, out: Candidate[], limit: number) => {
    for (const c of src ?? []) {
      if (out.length >= limit) break;
      if (!langs.has(c.lang) || seen.has(c.itemId)) continue;
      seen.add(c.itemId);
      out.push(c);
    }
  };
  const out: Candidate[] = [];
  const count = Math.max(0, input.count);
  if (input.track === "MIXED" && input.mode !== "REVIEW") {
    // keep about 50/50: fill each language up to half before the other takes the rest
    const half = Math.ceil(count / 2);
    for (const lang of ["EN", "BN"] as Lang[]) {
      const part: Candidate[] = [];
      take(input.due.filter((c) => c.lang === lang), part, half);
      take(input.fresh.filter((c) => c.lang === lang), part, half);
      out.push(...part);
    }
    take(input.due, out, count);
    take(input.fresh, out, count);
    take(input.extra, out, count);
    return interleaveByLang(out).slice(0, count);
  }
  take(input.due, out, count);
  if (input.mode !== "REVIEW") {
    take(input.fresh, out, count);
    take(input.extra, out, count);
  }
  return input.track === "MIXED" ? interleaveByLang(out) : out;
}

// ---------------------------------------------------------------------------
// Question choice + presentation
// ---------------------------------------------------------------------------

export interface QuestionChoice {
  id: string;
  type: QuestionType;
  /** cross-language "same meaning" question (MIXED bridge) */
  bridge?: boolean;
}

/**
 * Pick one question for an item, weighted by the level's type mix. MIXED adds bridge questions
 * (EN ⇄ BN equivalents) when the item has one. FLASHCARD prefers MCQ_MEANING (the card itself).
 */
export function chooseQuestion(
  available: QuestionChoice[],
  opts: { mode: PracticeMode; level: PracticeLevel | null; track: Track; allowMatch?: boolean },
  rng: Rng = Math.random,
): QuestionChoice | null {
  if (available.length === 0) return null;
  if (opts.mode === "FLASHCARD") return available.find((q) => q.type === "MCQ_MEANING" && !q.bridge) ?? available[0];
  const rule = ruleFor(opts.mode, opts.level);
  const weights: Record<string, number> = {};
  const byKey = new Map<string, QuestionChoice[]>();
  for (const q of available) {
    if (q.type === "MATCH" && opts.allowMatch === false) continue;
    const key = q.bridge ? "BRIDGE" : q.type;
    weights[key] = q.bridge ? (opts.track === "MIXED" ? 3 : 0) : rule.typeWeights[q.type];
    byKey.set(key, [...(byKey.get(key) ?? []), q]);
  }
  const key = pickWeighted(weights, rng);
  if (!key) return available.find((q) => q.type !== "MATCH") ?? null;
  const list = byKey.get(key)!;
  return list[Math.floor(rng() * list.length)];
}

export const INSTRUCTIONS: Record<QuestionType, { en: string; bn: string }> = {
  MCQ_MEANING: { en: "What does it mean?", bn: "এর মানে কী?" },
  MCQ_REVERSE: { en: "Which one has this meaning?", bn: "কোনটার এই মানে?" },
  FILL_BLANK: { en: "Fill in the blank", bn: "বাক্যটা পূরণ করো" },
  TRUE_FALSE: { en: "True or false?", bn: "ঠিক না ভুল?" },
  MATCH: { en: "Match the pairs", bn: "জোড়া মেলাও" },
};

export function instructionFor(type: QuestionType, bridgeTarget?: Lang | null): { en: string; bn: string } {
  if (type === "MCQ_REVERSE" && bridgeTarget) {
    return bridgeTarget === "EN"
      ? { en: "Which English idiom means the same?", bn: "ইংলিশে একই অর্থের কোনটা?" }
      : { en: "Which Bangla idiom means the same?", bn: "বাংলায় একই অর্থের কোনটা?" };
  }
  return INSTRUCTIONS[type];
}

export interface PresentableQuestion {
  type: QuestionType;
  options: GradableOption[];
}

export interface PresentedOptions {
  options: { id: string; text: string }[];
  match: { left: { id: string; text: string }[]; right: { id: string; text: string }[] } | null;
}

/**
 * Options as the learner sees them: shuffled, without `isCorrect`, trimmed to the level's option count
 * (the correct option is always kept). MATCH is split into shuffled left/right columns.
 * `optionCount` null = keep all (exams).
 */
export function presentOptions(
  q: PresentableQuestion,
  opts: { optionCount: number | null; fillBlankChips?: boolean },
  rng: Rng = Math.random,
): PresentedOptions {
  const strip = (o: GradableOption) => ({ id: o.id, text: o.text });
  if (q.type === "MATCH") {
    const left = q.options.filter((o) => o.sortOrder < MATCH_RIGHT_OFFSET);
    const right = q.options.filter((o) => o.sortOrder >= MATCH_RIGHT_OFFSET);
    return { options: [], match: { left: shuffle(left, rng).map(strip), right: shuffle(right, rng).map(strip) } };
  }
  if (q.type === "FILL_BLANK" && opts.fillBlankChips === false) return { options: [], match: null };
  if (q.type === "TRUE_FALSE") return { options: q.options.slice().sort((a, b) => a.sortOrder - b.sortOrder).map(strip), match: null };
  const correct = q.options.filter((o) => o.isCorrect);
  const wrong = q.options.filter((o) => !o.isCorrect);
  const n = opts.optionCount ?? q.options.length;
  const keepWrong = shuffle(wrong, rng).slice(0, Math.max(0, n - correct.length));
  return { options: shuffle([...correct.slice(0, 1), ...keepWrong], rng).map(strip), match: null };
}

export function hintFor(policy: HintPolicy, meaningBn: string | null | undefined, phase: "question" | "feedback"): string | null {
  if (!meaningBn || policy === "NEVER") return null;
  if (policy === "ALWAYS") return meaningBn;
  return phase === "feedback" ? meaningBn : null;
}

export function accuracy(correct: number, total: number): number {
  return total > 0 ? Math.round((correct / total) * 100) : 0;
}
