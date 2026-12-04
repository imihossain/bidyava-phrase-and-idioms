import { describe, expect, it } from "vitest";
import { attemptExpiresAt, canStartAttempt, gradeExam, isExpired, percentile, remainingSec, type ExamQuestionForGrading } from "./exam";
import { correctAnswerText, correctMatches, isAnswerCorrect, normalizeAnswer, type GradableQuestion } from "./grading";

const mcq: GradableQuestion = {
  type: "MCQ_MEANING",
  correctAnswer: null,
  options: [
    { id: "a", text: "A", isCorrect: true, matchKey: null, sortOrder: 0 },
    { id: "b", text: "B", isCorrect: false, matchKey: null, sortOrder: 1 },
  ],
};
const fill: GradableQuestion = {
  type: "FILL_BLANK",
  correctAnswer: "the ice",
  options: [
    { id: "f1", text: "the ice", isCorrect: true, matchKey: null, sortOrder: 0 },
    { id: "f2", text: "a leg", isCorrect: false, matchKey: null, sortOrder: 1 },
  ],
};
const match: GradableQuestion = {
  type: "MATCH",
  correctAnswer: null,
  options: [
    { id: "l1", text: "x", isCorrect: false, matchKey: "k1", sortOrder: 0 },
    { id: "l2", text: "y", isCorrect: false, matchKey: "k2", sortOrder: 1 },
    { id: "r2", text: "Y", isCorrect: false, matchKey: "k2", sortOrder: 100 },
    { id: "r1", text: "X", isCorrect: false, matchKey: "k1", sortOrder: 101 },
  ],
};

describe("answer checking", () => {
  it("MCQ / TRUE_FALSE by option id", () => {
    expect(isAnswerCorrect(mcq, { selectedOptionId: "a" })).toBe(true);
    expect(isAnswerCorrect(mcq, { selectedOptionId: "b" })).toBe(false);
    expect(isAnswerCorrect(mcq, { selectedOptionId: "zzz" })).toBe(false);
    expect(isAnswerCorrect(mcq, null)).toBe(false);
  });
  it("FILL_BLANK by chip or by normalised typed text", () => {
    expect(isAnswerCorrect(fill, { selectedOptionId: "f1" })).toBe(true);
    expect(isAnswerCorrect(fill, { selectedOptionId: "f2" })).toBe(false);
    expect(isAnswerCorrect(fill, { answerText: "  The   ICE! " })).toBe(true);
    expect(isAnswerCorrect(fill, { answerText: "ice" })).toBe(true); // leading article dropped
    expect(isAnswerCorrect(fill, { answerText: "fire" })).toBe(false);
    expect(isAnswerCorrect(fill, { answerText: "" })).toBe(false);
  });
  it("MATCH needs every pair right", () => {
    expect(correctMatches(match)).toEqual([
      { leftId: "l1", rightId: "r1" },
      { leftId: "l2", rightId: "r2" },
    ]);
    expect(isAnswerCorrect(match, { matches: [{ leftId: "l1", rightId: "r1" }, { leftId: "l2", rightId: "r2" }] })).toBe(true);
    expect(isAnswerCorrect(match, { matches: [{ leftId: "l1", rightId: "r1" }] })).toBe(false);
    expect(isAnswerCorrect(match, { matches: [{ leftId: "l1", rightId: "r2" }, { leftId: "l2", rightId: "r1" }] })).toBe(false);
  });
  it("normalizeAnswer", () => {
    expect(normalizeAnswer("“To break the ice.”")).toBe("break the ice");
    expect(normalizeAnswer("an  apple")).toBe("apple");
    expect(normalizeAnswer("ঘোড়ার ডিম।")).toBe("ঘোড়ার ডিম");
    expect(correctAnswerText(fill)).toBe("the ice");
    expect(correctAnswerText(mcq)).toBe("A");
    expect(correctAnswerText(match)).toBeNull();
  });
});

describe("gradeExam", () => {
  const qs: ExamQuestionForGrading[] = [
    { questionId: "q1", marks: 1, difficulty: "BEGINNER", question: mcq },
    { questionId: "q2", marks: 1, difficulty: "BEGINNER", question: fill },
    { questionId: "q3", marks: 1, difficulty: "ADVANCED", question: match },
  ];

  it("score, one-decimal percentage, pass mark, per-difficulty breakdown", () => {
    const g = gradeExam(qs, { q1: { selectedOptionId: "a" }, q2: { answerText: "the ice" } }, 60);
    expect(g).toMatchObject({ score: 2, totalMarks: 3, percentage: 66.7, passed: true, correctCount: 2 });
    expect(g.perQuestion.map((p) => p.isCorrect)).toEqual([true, true, false]);
    expect(g.byDifficulty).toEqual([
      { difficulty: "BEGINNER", correct: 2, total: 2 },
      { difficulty: "ADVANCED", correct: 0, total: 1 },
    ]);
  });

  it("passes at exactly passPercent; unanswered counts as wrong", () => {
    const two = qs.slice(0, 2);
    expect(gradeExam(two, new Map([["q1", { selectedOptionId: "a" }]]), 50)).toMatchObject({ percentage: 50, passed: true });
    expect(gradeExam(two, {}, 50)).toMatchObject({ score: 0, percentage: 0, passed: false });
  });

  it("weights marks", () => {
    const g = gradeExam([{ ...qs[0], marks: 3 }, qs[1]], { q1: { selectedOptionId: "a" } }, 70);
    expect(g).toMatchObject({ score: 3, totalMarks: 4, percentage: 75, passed: true });
  });

  it("no questions → 0%", () => {
    expect(gradeExam([], {}, 0)).toMatchObject({ percentage: 0, totalMarks: 0 });
  });
});

describe("exam timer + attempts", () => {
  const start = new Date("2026-01-01T10:00:00.000Z");
  const exp = attemptExpiresAt(start, 10);
  it("expiresAt = start + duration; 2 s grace", () => {
    expect(exp.toISOString()).toBe("2026-01-01T10:10:00.000Z");
    expect(remainingSec(exp, new Date("2026-01-01T10:09:00.500Z"))).toBe(59);
    expect(remainingSec(exp, new Date("2026-01-01T10:11:00.000Z"))).toBe(0);
    expect(isExpired(exp, new Date("2026-01-01T10:10:01.999Z"))).toBe(false);
    expect(isExpired(exp, new Date("2026-01-01T10:10:02.001Z"))).toBe(true);
  });
  it("maxAttempts", () => {
    expect(canStartAttempt(null, 99)).toBe(true);
    expect(canStartAttempt(3, 2)).toBe(true);
    expect(canStartAttempt(3, 3)).toBe(false);
  });
  it("percentile", () => {
    expect(percentile(1, 200)).toBe(1);
    expect(percentile(50, 200)).toBe(25);
    expect(percentile(1, 0)).toBe(0);
  });
});
