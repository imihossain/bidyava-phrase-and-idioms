/** Question serializers: learner view (no answers) and admin view. */
import type { Prisma } from "@phrase/db";
import {
  correctAnswerText,
  correctMatches,
  correctOption,
  hintFor,
  instructionFor,
  presentOptions,
  type GradableQuestion,
  type HintPolicy,
  type Rng,
} from "@phrase/core";
import type { api } from "@phrase/shared";
import { itemRef } from "./common";

export const QUESTION_INCLUDE = {
  options: { orderBy: { sortOrder: "asc" } },
  item: true,
} satisfies Prisma.QuestionInclude;
export type QuestionRow = Prisma.QuestionGetPayload<{ include: typeof QUESTION_INCLUDE }>;

export const gradable = (q: QuestionRow): GradableQuestion => ({
  type: q.type,
  correctAnswer: q.correctAnswer,
  options: q.options.map((o) => ({ id: o.id, text: o.text, isCorrect: o.isCorrect, matchKey: o.matchKey, sortOrder: o.sortOrder })),
});

/** Bridge question (MIXED): MCQ_REVERSE whose options are in the other language than its item. */
export const isBridge = (q: { type: string; lang: string; item?: { lang: string } | null }) =>
  q.type === "MCQ_REVERSE" && !!q.item && q.item.lang !== q.lang;

export function questionPublic(
  q: QuestionRow,
  opts: { optionCount: number | null; fillBlankChips?: boolean; hint: HintPolicy; marks?: number },
  rng: Rng,
): api.QuestionPublic {
  const bridge = isBridge(q);
  const ins = instructionFor(q.type, bridge ? q.lang : null);
  const pres = presentOptions(gradable(q), { optionCount: opts.optionCount, fillBlankChips: opts.fillBlankChips }, rng);
  return {
    id: q.id,
    type: q.type,
    lang: q.lang,
    instructionEn: ins.en,
    instructionBn: ins.bn,
    prompt: q.prompt,
    options: pres.options,
    match: pres.match,
    // MATCH right column is already meaningBn; MCQ_MEANING options are meanings — a hint would give it away
    hint: q.type === "MATCH" || q.type === "MCQ_MEANING" ? null : hintFor(opts.hint, q.item?.meaningBn, "question"),
    ...(opts.marks !== undefined ? { marks: opts.marks } : {}),
  };
}

export function answerReveal(q: QuestionRow) {
  const g = gradable(q);
  const opt = q.type === "MATCH" ? null : correctOption(g);
  return {
    correctOptionId: opt?.id ?? null,
    correctAnswer: correctAnswerText(g),
    correctMatches: q.type === "MATCH" ? correctMatches(g) : null,
    explanation: q.explanation,
    item: q.item ? itemRef(q.item) : null,
  };
}

export function adminQuestion(q: QuestionRow): api.AdminQuestion {
  return {
    id: q.id,
    itemId: q.itemId,
    item: q.item ? itemRef(q.item) : null,
    type: q.type,
    lang: q.lang,
    prompt: q.prompt,
    correctAnswer: q.correctAnswer,
    explanation: q.explanation,
    difficulty: q.difficulty,
    status: q.status,
    createdAt: q.createdAt.toISOString(),
    options: q.options.map((o) => ({ id: o.id, text: o.text, isCorrect: o.isCorrect, matchKey: o.matchKey, sortOrder: o.sortOrder })),
  };
}
