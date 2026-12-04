/** Exams (PLAN §6.3): server-side timer, autosave, grading, XP, rank, leaderboards. */
import { prisma, type ExamAttempt, type Prisma, type User } from "@phrase/db";
import {
  attemptExpiresAt,
  canStartAttempt,
  examXp,
  gradeExam,
  isExpired,
  percentile,
  publicName,
  remainingSec,
  seededRng,
  shuffle,
  weekEndsAt,
  type AnswerInput,
} from "@phrase/core";
import type { api } from "@phrase/shared";
import { errors } from "../http";
import { addXp, awardBadge, type Tx } from "./common";
import { advanceExamTasks } from "./missions";
import { QUESTION_INCLUDE, answerReveal, gradable, questionPublic, type QuestionRow } from "./questions";

const EXAM_LIST_INCLUDE = { questions: { select: { marks: true, question: { select: { type: true } } } } } satisfies Prisma.ExamInclude;
type ExamListRow = Prisma.ExamGetPayload<{ include: typeof EXAM_LIST_INCLUDE }>;

export async function findExam(idOrSlug: string, publishedOnly = true) {
  const e = await prisma.exam.findFirst({
    where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }], ...(publishedOnly ? { status: "PUBLISHED" } : {}) },
    include: EXAM_LIST_INCLUDE,
  });
  if (!e) throw errors.notFound("Exam");
  return e;
}

export async function examSummaries(user: User | null, exams: ExamListRow[]): Promise<api.ExamSummary[]> {
  const attempts = user
    ? await prisma.examAttempt.findMany({ where: { userId: user.id, examId: { in: exams.map((e) => e.id) } }, orderBy: { startedAt: "desc" } })
    : [];
  const people = await prisma.examAttempt.groupBy({ by: ["examId", "userId"], where: { examId: { in: exams.map((e) => e.id) } } });
  const participants = new Map<string, number>();
  for (const p of people) participants.set(p.examId, (participants.get(p.examId) ?? 0) + 1);
  const endsAt = weekEndsAt(new Date(), user?.timezone || "Asia/Dhaka").toISOString();
  return exams.map((e) => {
    const mine = attempts.filter((a) => a.examId === e.id);
    const graded = mine.filter((a) => a.status !== "IN_PROGRESS");
    const best = graded.slice().sort((a, b) => (b.percentage ?? 0) - (a.percentage ?? 0))[0];
    const open = mine.find((a) => a.status === "IN_PROGRESS" && !isExpired(a.expiresAt));
    return {
      id: e.id,
      slug: e.slug,
      titleEn: e.titleEn,
      titleBn: e.titleBn,
      descriptionEn: e.descriptionEn,
      descriptionBn: e.descriptionBn,
      track: e.track,
      difficulty: e.difficulty,
      durationMin: e.durationMin,
      passPercent: e.passPercent,
      isFree: e.isFree,
      maxAttempts: e.maxAttempts,
      questionCount: e.questions.length,
      totalMarks: e.questions.reduce((s, q) => s + q.marks, 0),
      myAttempts: mine.length,
      myBest: best ? { percentage: best.percentage ?? 0, passed: !!best.passed, score: best.score } : null,
      inProgressAttemptId: open?.id ?? null,
      locked: !open && !canStartAttempt(e.maxAttempts, mine.length),
      weekly: e.isWeekly,
      endsAt: e.isWeekly ? endsAt : null,
      participants: participants.get(e.id) ?? 0,
    };
  });
}

export const attemptLite = (a: ExamAttempt): api.AttemptLite => ({
  id: a.id,
  status: a.status,
  startedAt: a.startedAt.toISOString(),
  submittedAt: a.submittedAt?.toISOString() ?? null,
  score: a.score,
  totalMarks: a.totalMarks,
  percentage: a.percentage,
  passed: a.passed,
  xpEarned: a.xpEarned,
});

export async function examDetail(user: User | null, idOrSlug: string): Promise<api.ExamDetail> {
  const e = await findExam(idOrSlug);
  const [summary] = await examSummaries(user, [e]);
  const counts = new Map<string, number>();
  for (const q of e.questions) counts.set(q.question.type, (counts.get(q.question.type) ?? 0) + 1);
  const attempts = user ? await prisma.examAttempt.findMany({ where: { userId: user.id, examId: e.id }, orderBy: { startedAt: "desc" } }) : [];
  return {
    ...summary,
    typeBreakdown: [...counts.entries()].map(([type, count]) => ({ type: type as api.QuestionType, count })),
    attempts: attempts.map(attemptLite),
  };
}

// ---------------------------------------------------------------------------
// Attempts
// ---------------------------------------------------------------------------

const ATTEMPT_INCLUDE = {
  exam: { include: { questions: { orderBy: { sortOrder: "asc" }, include: { question: { include: QUESTION_INCLUDE } } } } },
  answers: true,
} satisfies Prisma.ExamAttemptInclude;
type AttemptRow = Prisma.ExamAttemptGetPayload<{ include: typeof ATTEMPT_INCLUDE }>;

const MATCH_PREFIX = "match:";
function answerInputOf(a: { selectedOptionId: string | null; answerText: string | null } | undefined): AnswerInput | null {
  if (!a) return null;
  if (a.answerText?.startsWith(MATCH_PREFIX)) {
    try {
      return { matches: JSON.parse(a.answerText.slice(MATCH_PREFIX.length)) };
    } catch {
      return { matches: [] };
    }
  }
  return { selectedOptionId: a.selectedOptionId ?? undefined, answerText: a.answerText ?? undefined };
}

function orderedQuestions(a: AttemptRow) {
  const qs = a.exam.questions;
  return a.exam.shuffleQuestions ? shuffle(qs, seededRng(`attempt:${a.id}`)) : qs;
}

async function loadAttempt(db: Tx | typeof prisma, id: string) {
  return db.examAttempt.findUnique({ where: { id }, include: ATTEMPT_INCLUDE });
}

interface GradeExtras {
  missionTask: api.TaskProgress | null;
}

/** Grade an IN_PROGRESS attempt (submit or timeout). Returns mission progress, if any. */
async function finalize(attemptId: string, user: User, status: "SUBMITTED" | "EXPIRED"): Promise<GradeExtras> {
  return prisma.$transaction(async (tx) => {
    const a = await loadAttempt(tx, attemptId);
    if (!a || a.status !== "IN_PROGRESS") return { missionTask: null };
    const answers = new Map(a.answers.map((x) => [x.questionId, answerInputOf(x) ?? {}]));
    const g = gradeExam(
      a.exam.questions.map((eq) => ({ questionId: eq.questionId, marks: eq.marks, difficulty: eq.question.difficulty, question: gradable(eq.question) })),
      answers,
      a.exam.passPercent,
    );
    const prevPass = await tx.examAttempt.count({ where: { userId: a.userId, examId: a.examId, passed: true, id: { not: a.id } } });
    const xp = examXp(g.percentage, g.passed, prevPass === 0);
    for (const pq of g.perQuestion) {
      await tx.examAnswer.upsert({
        where: { attemptId_questionId: { attemptId: a.id, questionId: pq.questionId } },
        create: { attemptId: a.id, questionId: pq.questionId, isCorrect: pq.isCorrect, marksAwarded: pq.marksAwarded },
        update: { isCorrect: pq.isCorrect, marksAwarded: pq.marksAwarded },
      });
    }
    const submittedAt = status === "EXPIRED" ? a.expiresAt : new Date();
    await tx.examAttempt.update({
      where: { id: a.id },
      data: { status, submittedAt, score: g.score, totalMarks: g.totalMarks, percentage: g.percentage, passed: g.passed, xpEarned: xp },
    });
    await addXp(tx, user, xp, "EXAM", a.id);
    if (g.percentage >= 100) await awardBadge(tx, user.id, "PERFECT_EXAM");
    const missionTask = g.passed ? await advanceExamTasks(tx, user, a.examId) : null;
    return { missionTask };
  });
}

/** Lazily expire an attempt whose time ran out. */
async function settle(a: AttemptRow, user: User): Promise<AttemptRow> {
  if (a.status === "IN_PROGRESS" && isExpired(a.expiresAt)) {
    await finalize(a.id, user, "EXPIRED");
    return (await loadAttempt(prisma, a.id))!;
  }
  return a;
}

async function rankOf(a: AttemptRow) {
  if (a.status === "IN_PROGRESS" || a.percentage == null) return null;
  const best = await prisma.examAttempt.groupBy({
    by: ["userId"],
    where: { examId: a.examId, status: { in: ["SUBMITTED", "EXPIRED"] } },
    _max: { percentage: true },
  });
  const mine = Math.max(a.percentage, best.find((b) => b.userId === a.userId)?._max.percentage ?? 0);
  const position = 1 + best.filter((b) => b.userId !== a.userId && (b._max.percentage ?? 0) > mine).length;
  const of = Math.max(best.length, 1);
  return { position, of, percentile: percentile(position, of) };
}

export async function attemptResponse(a: AttemptRow, user: User, extra: { resumed?: boolean; missionTask?: api.TaskProgress | null } = {}): Promise<api.ExamAttemptResponse> {
  const graded = a.status !== "IN_PROGRESS";
  const byQ = new Map(a.answers.map((x) => [x.questionId, x]));
  const number = await prisma.examAttempt.count({ where: { userId: a.userId, examId: a.examId, startedAt: { lte: a.startedAt } } });
  const now = new Date();
  const questions = orderedQuestions(a).map((eq) => {
    const q: QuestionRow = eq.question;
    const saved = byQ.get(q.id);
    const input = answerInputOf(saved);
    const reveal = graded ? answerReveal(q) : null;
    return {
      ...questionPublic(q, { optionCount: null, fillBlankChips: true, hint: "NEVER", marks: eq.marks }, seededRng(`${a.id}:${q.id}`)),
      difficulty: q.difficulty,
      answer:
        saved && input
          ? { selectedOptionId: input.selectedOptionId ?? null, answerText: input.matches ? null : (input.answerText ?? null), ...(input.matches ? { matches: input.matches } : {}) }
          : null,
      review: reveal
        ? {
            isCorrect: saved?.isCorrect ?? false,
            marksAwarded: saved?.marksAwarded ?? 0,
            correctOptionId: reveal.correctOptionId,
            correctAnswer: reveal.correctAnswer,
            correctMatches: reveal.correctMatches,
            explanation: reveal.explanation,
            item: reveal.item,
          }
        : null,
    };
  });
  let result: api.ExamAttemptResponse["result"] = null;
  if (graded) {
    const byDiff = new Map<string, { correct: number; total: number }>();
    for (const eq of a.exam.questions) {
      const d = byDiff.get(eq.question.difficulty) ?? { correct: 0, total: 0 };
      d.total++;
      if (byQ.get(eq.questionId)?.isCorrect) d.correct++;
      byDiff.set(eq.question.difficulty, d);
    }
    const earlierPass = await prisma.examAttempt.count({
      where: { userId: a.userId, examId: a.examId, passed: true, startedAt: { lt: a.startedAt } },
    });
    result = {
      score: a.score,
      totalMarks: a.totalMarks,
      percentage: a.percentage ?? 0,
      passed: !!a.passed,
      xpEarned: a.xpEarned,
      correctCount: a.answers.filter((x) => x.isCorrect).length,
      durationSec: Math.max(0, Math.round(((a.submittedAt ?? now).getTime() - a.startedAt.getTime()) / 1000)),
      byDifficulty: [...byDiff.entries()].map(([difficulty, v]) => ({ difficulty: difficulty as api.Difficulty, ...v })),
      rank: await rankOf(a),
      firstPass: !!a.passed && earlierPass === 0,
      missionTask: extra.missionTask ?? null,
    };
  }
  return {
    id: a.id,
    exam: {
      id: a.exam.id,
      slug: a.exam.slug,
      titleEn: a.exam.titleEn,
      titleBn: a.exam.titleBn,
      track: a.exam.track,
      difficulty: a.exam.difficulty,
      durationMin: a.exam.durationMin,
      passPercent: a.exam.passPercent,
    },
    status: a.status,
    attemptNumber: number,
    resumed: !!extra.resumed,
    startedAt: a.startedAt.toISOString(),
    expiresAt: a.expiresAt.toISOString(),
    submittedAt: a.submittedAt?.toISOString() ?? null,
    serverNow: now.toISOString(),
    remainingSec: graded ? 0 : remainingSec(a.expiresAt, now),
    questions,
    result,
  };
}

export async function startAttempt(user: User, examIdOrSlug: string): Promise<{ body: api.ExamAttemptResponse; created: boolean }> {
  const e = await findExam(examIdOrSlug);
  if (e.questions.length === 0) throw errors.conflict("This exam has no questions yet");
  const open = await prisma.examAttempt.findFirst({ where: { userId: user.id, examId: e.id, status: "IN_PROGRESS" }, orderBy: { startedAt: "desc" } });
  if (open) {
    const a = await settle((await loadAttempt(prisma, open.id))!, user);
    if (a.status === "IN_PROGRESS") return { body: await attemptResponse(a, user, { resumed: true }), created: false };
  }
  const used = await prisma.examAttempt.count({ where: { userId: user.id, examId: e.id } });
  if (!canStartAttempt(e.maxAttempts, used)) throw errors.limit(`You have used all ${e.maxAttempts} attempts for this exam`);
  const now = new Date();
  const created = await prisma.examAttempt.create({
    data: {
      examId: e.id,
      userId: user.id,
      startedAt: now,
      expiresAt: attemptExpiresAt(now, e.durationMin),
      totalMarks: e.questions.reduce((s, q) => s + q.marks, 0),
    },
  });
  return { body: await attemptResponse((await loadAttempt(prisma, created.id))!, user), created: true };
}

async function ownAttempt(user: User, id: string) {
  const a = await loadAttempt(prisma, id);
  if (!a || a.userId !== user.id) throw errors.notFound("Exam attempt");
  return a;
}

export async function getAttempt(user: User, id: string) {
  const a = await settle(await ownAttempt(user, id), user);
  return attemptResponse(a, user);
}

export async function saveAnswers(user: User, id: string, body: api.SaveExamAnswersBody): Promise<api.SaveExamAnswersResponse> {
  const a = await ownAttempt(user, id);
  if (a.status !== "IN_PROGRESS") throw errors.expired("This attempt is already submitted", "exam.expired");
  if (isExpired(a.expiresAt)) {
    await finalize(a.id, user, "EXPIRED");
    throw errors.expired("Time is up — the exam was submitted automatically", "exam.expired");
  }
  const byQ = new Map(a.exam.questions.map((eq) => [eq.questionId, eq.question]));
  let saved = 0;
  await prisma.$transaction(async (tx) => {
    for (const ans of body.answers) {
      const q = byQ.get(ans.questionId);
      if (!q) throw errors.badRequest(`Question ${ans.questionId} is not part of this exam`);
      const data =
        q.type === "MATCH"
          ? { selectedOptionId: null, answerText: `${MATCH_PREFIX}${JSON.stringify(ans.matches ?? [])}` }
          : {
              selectedOptionId: ans.selectedOptionId && q.options.some((o) => o.id === ans.selectedOptionId) ? ans.selectedOptionId : null,
              answerText: ans.answerText ?? null,
            };
      await tx.examAnswer.upsert({
        where: { attemptId_questionId: { attemptId: a.id, questionId: q.id } },
        create: { attemptId: a.id, questionId: q.id, ...data },
        update: data,
      });
      saved++;
    }
  });
  const answeredCount = await prisma.examAnswer.count({ where: { attemptId: a.id } });
  return { saved, answeredCount, remainingSec: remainingSec(a.expiresAt) };
}

export async function submitAttempt(user: User, id: string, body?: api.SaveExamAnswersBody | null) {
  const a = await ownAttempt(user, id);
  let missionTask: api.TaskProgress | null = null;
  if (a.status === "IN_PROGRESS") {
    const late = isExpired(a.expiresAt);
    if (!late && body?.answers?.length) await saveAnswers(user, id, body);
    missionTask = (await finalize(a.id, user, late ? "EXPIRED" : "SUBMITTED")).missionTask;
  }
  return attemptResponse((await loadAttempt(prisma, id))!, user, { missionTask });
}

/** Cron: auto-grade attempts whose time ran out. */
export async function expireAttempts(): Promise<number> {
  const stale = await prisma.examAttempt.findMany({
    where: { status: "IN_PROGRESS", expiresAt: { lt: new Date(Date.now() - 5000) } },
    include: { user: true },
  });
  for (const a of stale) await finalize(a.id, a.user, "EXPIRED");
  return stale.length;
}

// ---------------------------------------------------------------------------
// Leaderboards
// ---------------------------------------------------------------------------

export async function examLeaderboard(user: User | null, idOrSlug: string, limit = 20): Promise<api.LeaderboardResponse> {
  const e = await findExam(idOrSlug);
  const attempts = await prisma.examAttempt.findMany({
    where: { examId: e.id, status: { in: ["SUBMITTED", "EXPIRED"] } },
    include: { user: { select: { id: true, name: true, image: true } } },
  });
  const time = (a: (typeof attempts)[number]) => Math.round(((a.submittedAt ?? a.expiresAt).getTime() - a.startedAt.getTime()) / 1000);
  const best = new Map<string, (typeof attempts)[number]>();
  for (const a of attempts) {
    const b = best.get(a.userId);
    if (!b || a.score > b.score || (a.score === b.score && time(a) < time(b))) best.set(a.userId, a);
  }
  const rows = [...best.values()].sort((a, b) => b.score - a.score || time(a) - time(b));
  const entries: api.LeaderboardEntry[] = rows.map((a, i) => ({
    rank: i + 1,
    userId: a.userId,
    name: publicName(a.user.name),
    image: a.user.image,
    score: a.score,
    totalMarks: a.totalMarks,
    percentage: a.percentage,
    timeSec: time(a),
    isMe: a.userId === user?.id,
  }));
  return { items: entries.slice(0, limit), me: entries.find((x) => x.isMe) ?? null, total: entries.length };
}

export async function xpLeaderboard(user: User | null, period: "week" | "all", limit = 20): Promise<api.LeaderboardResponse> {
  let rows: { userId: string; xp: number }[];
  if (period === "week") {
    const g = await prisma.xpEvent.groupBy({
      by: ["userId"],
      where: { createdAt: { gte: new Date(Date.now() - 7 * 86400_000) } },
      _sum: { amount: true },
    });
    rows = g.map((x) => ({ userId: x.userId, xp: x._sum.amount ?? 0 })).filter((x) => x.xp > 0);
  } else {
    rows = (await prisma.user.findMany({ where: { xp: { gt: 0 } }, select: { id: true, xp: true } })).map((u) => ({ userId: u.id, xp: u.xp }));
  }
  rows.sort((a, b) => b.xp - a.xp);
  const users = await prisma.user.findMany({ where: { id: { in: rows.map((r) => r.userId) } }, select: { id: true, name: true, image: true } });
  const byId = new Map(users.map((u) => [u.id, u]));
  const entries: api.LeaderboardEntry[] = rows.map((r, i) => ({
    rank: i + 1,
    userId: r.userId,
    name: publicName(byId.get(r.userId)?.name),
    image: byId.get(r.userId)?.image ?? null,
    score: r.xp,
    totalMarks: null,
    percentage: null,
    timeSec: null,
    isMe: r.userId === user?.id,
  }));
  return { items: entries.slice(0, limit), me: entries.find((x) => x.isMe) ?? null, total: entries.length };
}
