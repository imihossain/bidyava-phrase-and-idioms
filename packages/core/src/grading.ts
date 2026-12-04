/**
 * Answer checking shared by practice and exams.
 * MATCH questions: left options have sortOrder < 100, right options sortOrder ≥ 100; a pair shares `matchKey`.
 */
export type QuestionType = "MCQ_MEANING" | "MCQ_REVERSE" | "FILL_BLANK" | "TRUE_FALSE" | "MATCH";

export interface GradableOption {
  id: string;
  text: string;
  isCorrect: boolean;
  matchKey: string | null;
  sortOrder: number;
}

export interface GradableQuestion {
  type: QuestionType;
  correctAnswer: string | null;
  options: GradableOption[];
}

export interface AnswerInput {
  selectedOptionId?: string | null;
  answerText?: string | null;
  matches?: { leftId: string; rightId: string }[] | null;
}

export const MATCH_RIGHT_OFFSET = 100;
export const isMatchLeft = (o: { sortOrder: number }) => o.sortOrder < MATCH_RIGHT_OFFSET;

/** Lower-case, strip punctuation/quotes, collapse spaces, drop a leading English article. */
export function normalizeAnswer(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’“”'"`.,!?;:()\[\]{}।॥\-–—_/]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(a|an|the|to) /, "");
}

export function correctOption(q: GradableQuestion): GradableOption | null {
  return q.options.find((o) => o.isCorrect) ?? null;
}

export function correctMatches(q: GradableQuestion): { leftId: string; rightId: string }[] {
  const left = q.options.filter(isMatchLeft);
  const right = q.options.filter((o) => !isMatchLeft(o));
  return left
    .map((l) => ({ leftId: l.id, rightId: right.find((r) => r.matchKey && r.matchKey === l.matchKey)?.id ?? "" }))
    .filter((p) => p.rightId);
}

export function isAnswerCorrect(q: GradableQuestion, a: AnswerInput | null | undefined): boolean {
  if (!a) return false;
  switch (q.type) {
    case "MCQ_MEANING":
    case "MCQ_REVERSE":
    case "TRUE_FALSE": {
      const o = q.options.find((x) => x.id === a.selectedOptionId);
      return !!o?.isCorrect;
    }
    case "FILL_BLANK": {
      const target = q.correctAnswer ?? correctOption(q)?.text ?? "";
      if (a.selectedOptionId) {
        const o = q.options.find((x) => x.id === a.selectedOptionId);
        if (!o) return false;
        return o.isCorrect || normalizeAnswer(o.text) === normalizeAnswer(target);
      }
      if (!a.answerText) return false;
      return !!target && normalizeAnswer(a.answerText) === normalizeAnswer(target);
    }
    case "MATCH": {
      const expected = correctMatches(q);
      if (!a.matches || expected.length === 0) return false;
      const given = new Map(a.matches.map((m) => [m.leftId, m.rightId]));
      return expected.every((p) => given.get(p.leftId) === p.rightId);
    }
  }
}

/** Human-readable right answer (for feedback). */
export function correctAnswerText(q: GradableQuestion): string | null {
  if (q.type === "MATCH") return null;
  if (q.type === "FILL_BLANK") return q.correctAnswer ?? correctOption(q)?.text ?? null;
  return correctOption(q)?.text ?? null;
}
