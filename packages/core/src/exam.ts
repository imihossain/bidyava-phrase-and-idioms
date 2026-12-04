/** Exam engine helpers — docs/PLAN.md §6.3 (timer is server-side; this is pure math). */
import { isAnswerCorrect, type AnswerInput, type GradableQuestion } from "./grading";
import { examXp } from "./xp";

export interface ExamQuestionForGrading {
  questionId: string;
  marks: number;
  difficulty?: string;
  question: GradableQuestion;
}

export interface GradedQuestion {
  questionId: string;
  isCorrect: boolean;
  marksAwarded: number;
}

export interface ExamGrade {
  score: number;
  totalMarks: number;
  /** 0..100, one decimal */
  percentage: number;
  passed: boolean;
  correctCount: number;
  perQuestion: GradedQuestion[];
  byDifficulty: { difficulty: string; correct: number; total: number }[];
}

export function gradeExam(
  questions: ExamQuestionForGrading[],
  answers: Map<string, AnswerInput> | Record<string, AnswerInput>,
  passPercent: number,
): ExamGrade {
  const get = (id: string) => (answers instanceof Map ? answers.get(id) : answers[id]);
  let score = 0;
  let totalMarks = 0;
  let correctCount = 0;
  const diff = new Map<string, { correct: number; total: number }>();
  const perQuestion = questions.map((q) => {
    const isCorrect = isAnswerCorrect(q.question, get(q.questionId));
    const marksAwarded = isCorrect ? q.marks : 0;
    totalMarks += q.marks;
    score += marksAwarded;
    if (isCorrect) correctCount++;
    if (q.difficulty) {
      const d = diff.get(q.difficulty) ?? { correct: 0, total: 0 };
      d.total++;
      if (isCorrect) d.correct++;
      diff.set(q.difficulty, d);
    }
    return { questionId: q.questionId, isCorrect, marksAwarded };
  });
  const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 1000) / 10 : 0;
  return {
    score,
    totalMarks,
    percentage,
    passed: percentage >= passPercent,
    correctCount,
    perQuestion,
    byDifficulty: [...diff.entries()].map(([difficulty, v]) => ({ difficulty, ...v })),
  };
}

export function attemptExpiresAt(startedAt: Date, durationMin: number): Date {
  return new Date(startedAt.getTime() + durationMin * 60_000);
}

export function remainingSec(expiresAt: Date, now: Date = new Date()): number {
  return Math.max(0, Math.floor((expiresAt.getTime() - now.getTime()) / 1000));
}

/** Answers are accepted for `graceMs` after expiry to absorb network latency. */
export function isExpired(expiresAt: Date, now: Date = new Date(), graceMs = 2000): boolean {
  return now.getTime() > expiresAt.getTime() + graceMs;
}

export function canStartAttempt(maxAttempts: number | null | undefined, used: number): boolean {
  return maxAttempts == null || used < maxAttempts;
}

/** "top N%" for a 1-based rank. */
export function percentile(position: number, of: number): number {
  if (of <= 0) return 0;
  return Math.max(1, Math.round((position / of) * 100));
}

