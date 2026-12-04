/**
 * Practice (PLAN §6.1–6.2): build a session, serve questions, grade answers (SM-2, XP, DailyActivity, streak,
 * mission task progress) and finish with a summary.
 */
import { prisma, type PracticeSession, type User } from "@phrase/db";
import {
  XP,
  accuracy,
  buildPracticeSet,
  chooseQuestion,
  hintFor,
  isAnswerCorrect,
  levelFromXp,
  levelForDifficulty,
  practiceAnswerXp,
  quizQuality,
  ratingToQuality,
  review,
  ruleFor,
  seededRng,
  shuffle,
  trackLangs,
  xpLevelInfo,
  type Candidate,
  type LevelRule,
  type PracticeLevel,
} from "@phrase/core";
import type { api } from "@phrase/shared";
import { errors } from "../http";
import {
  addXp,
  awardBadge,
  bumpActivity,
  checkMasteryBadges,
  goalOf,
  itemRef,
  streakOf,
  todayOf,
  touchStreak,
} from "./common";
import { advanceTask } from "./missions";
import { QUESTION_INCLUDE, answerReveal, gradable, isBridge, questionPublic, type QuestionRow } from "./questions";

type Body = api.StartPracticeBody;

interface Plan {
  mode: api.PracticeMode;
  track: api.Track;
  level: PracticeLevel | null;
  /** flashcards (FLASHCARD mode or a mission LEARN task) */
  cards: boolean;
  count: number;
  candidates: Candidate[];
  userMissionTaskId: string | null;
}

const rngFor = (sessionId: string, questionId: string) => seededRng(`${sessionId}:${questionId}`);

function sessionRule(s: Pick<PracticeSession, "mode" | "level">): LevelRule {
  return ruleFor(s.mode, s.level);
}

async function sessionIsCards(s: Pick<PracticeSession, "mode" | "userMissionTaskId">) {
  if (s.mode === "FLASHCARD") return true;
  if (s.mode !== "MISSION" || !s.userMissionTaskId) return false;
  const t = await prisma.userMissionTask.findUnique({ where: { id: s.userMissionTaskId }, include: { missionTask: true } });
  return t?.missionTask.type === "LEARN_ITEMS";
}

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

async function planGeneral(user: User, body: Body): Promise<Plan> {
  const mode = body.mode;
  const track = body.track ?? user.preferredTrack;
  const level: PracticeLevel | null = mode === "REVIEW" ? null : (body.level ?? user.practiceLevel);
  const rule = ruleFor(mode, level);
  const count = body.count ?? Math.min(50, Math.max(1, user.dailyGoal));
  const langs = trackLangs(track);
  const category = body.category ? await prisma.category.findUnique({ where: { slug: body.category } }) : null;
  if (body.category && !category) throw errors.notFound("Category");
  const itemWhere = { status: "PUBLISHED" as const, lang: { in: langs }, ...(category ? { categoryId: category.id } : {}) };
  const now = new Date();

  const progress = await prisma.userItemProgress.findMany({
    where: { userId: user.id, item: itemWhere },
    include: { item: { select: { lang: true, difficulty: true } } },
    orderBy: { dueAt: "asc" },
  });
  const seenIds = new Set(progress.filter((p) => p.status !== "NEW").map((p) => p.itemId));
  const due = progress.filter((p) => p.status !== "NEW" && p.dueAt <= now).map((p) => ({ itemId: p.itemId, lang: p.item.lang }));
  const extra = shuffle(
    progress.filter((p) => p.status !== "NEW" && p.dueAt > now && rule.difficulties.includes(p.item.difficulty)),
  ).map((p) => ({ itemId: p.itemId, lang: p.item.lang }));
  const freshRows =
    mode === "REVIEW"
      ? []
      : await prisma.item.findMany({ where: { ...itemWhere, difficulty: { in: rule.difficulties } }, select: { id: true, lang: true } });
  const fresh = shuffle(freshRows.filter((i) => !seenIds.has(i.id))).map((i) => ({ itemId: i.id, lang: i.lang }));
  const candidates = buildPracticeSet({ mode, track, count, due, fresh, extra });
  return { mode, track, level, cards: mode === "FLASHCARD", count, candidates, userMissionTaskId: null };
}

async function planMission(user: User, body: Body): Promise<Plan> {
  if (!body.userMissionTaskId) throw errors.badRequest("userMissionTaskId is required for MISSION practice");
  const t = await prisma.userMissionTask.findUnique({
    where: { id: body.userMissionTaskId },
    include: {
      missionTask: { include: { items: true } },
      userMissionDay: { include: { userMission: { include: { mission: { include: { days: { include: { tasks: { include: { items: true } } } } } } } } } },
    },
  });
  if (!t || t.userMissionDay.userMission.userId !== user.id) throw errors.notFound("Mission task");
  const um = t.userMissionDay.userMission;
  if (um.status !== "ACTIVE") throw errors.conflict("This mission is not active");
  if (t.missionTask.type === "EXAM") throw errors.badRequest("EXAM tasks are taken as an exam, not practice");
  const mission = um.mission;
  const track = mission.track;
  const level = levelForDifficulty(mission.difficulty);
  const dayNo = t.userMissionDay.dayNumber;
  const learnItems = (pred: (d: number) => boolean) =>
    mission.days
      .filter((d) => pred(d.dayNumber))
      .sort((a, b) => b.dayNumber - a.dayNumber)
      .flatMap((d) => d.tasks.filter((x) => x.type === "LEARN_ITEMS").flatMap((x) => x.items.map((i) => i.itemId)));
  const remaining = Math.max(1, t.missionTask.targetCount - t.progress);
  const count = Math.min(50, body.count ?? remaining);
  let ids: string[];
  const type = t.missionTask.type;
  if (type === "LEARN_ITEMS") {
    const own = t.missionTask.items.map((i) => i.itemId);
    const learned = new Set(
      (await prisma.userItemProgress.findMany({ where: { userId: user.id, itemId: { in: own }, status: { not: "NEW" } } })).map((p) => p.itemId),
    );
    ids = [...own.filter((i) => !learned.has(i)), ...own.filter((i) => learned.has(i))];
  } else if (type === "REVIEW") {
    const earlier = learnItems((d) => d < dayNo);
    ids = shuffle(earlier.length ? earlier : learnItems((d) => d <= dayNo));
  } else {
    const todays = learnItems((d) => d === dayNo);
    ids = [...shuffle(todays), ...shuffle(learnItems((d) => d < dayNo))];
  }
  ids = [...new Set(ids)];
  if (ids.length === 0) {
    const langs = trackLangs(track);
    ids = shuffle(await prisma.item.findMany({ where: { status: "PUBLISHED", lang: { in: langs } }, select: { id: true } })).map((i) => i.id);
  }
  const items = await prisma.item.findMany({ where: { id: { in: ids } }, select: { id: true, lang: true } });
  const langOf = new Map(items.map((i) => [i.id, i.lang]));
  const ordered = ids.filter((i) => langOf.has(i)).map((i) => ({ itemId: i, lang: langOf.get(i)! }));
  const candidates =
    type === "LEARN_ITEMS"
      ? ordered.slice(0, count)
      : buildPracticeSet({ mode: "QUIZ", track, count, due: [], fresh: ordered, extra: ordered });
  // top up when the pool is smaller than the count (repeat items)
  return { mode: "MISSION", track, level, cards: type === "LEARN_ITEMS", count, candidates, userMissionTaskId: t.id };
}

async function pickQuestions(plan: Plan): Promise<QuestionRow[]> {
  const ids = plan.candidates.map((c) => c.itemId);
  const rows = await prisma.question.findMany({
    where: { itemId: { in: ids }, status: "PUBLISHED" },
    include: QUESTION_INCLUDE,
  });
  const byItem = new Map<string, QuestionRow[]>();
  for (const q of rows) {
    if (!q.itemId || !q.item) continue;
    if (plan.track !== "MIXED" && q.lang !== q.item.lang) continue;
    if (plan.cards && (q.type === "MATCH" || isBridge(q))) continue;
    byItem.set(q.itemId, [...(byItem.get(q.itemId) ?? []), q]);
  }
  const out: QuestionRow[] = [];
  const used = new Set<string>();
  let matchUsed = false;
  for (const c of plan.candidates) {
    const avail = (byItem.get(c.itemId) ?? []).filter((q) => !used.has(q.id));
    const choice = chooseQuestion(
      avail.map((q) => ({ id: q.id, type: q.type, bridge: isBridge(q) })),
      { mode: plan.cards ? "FLASHCARD" : plan.mode === "MISSION" ? "QUIZ" : plan.mode, level: plan.level, track: plan.track, allowMatch: !matchUsed },
    );
    if (!choice) continue;
    const q = avail.find((x) => x.id === choice.id)!;
    if (q.type === "MATCH") matchUsed = true;
    used.add(q.id);
    out.push(q);
  }
  return out;
}

export async function startPractice(user: User, body: Body): Promise<api.PracticeSessionResponse> {
  const plan = body.mode === "MISSION" ? await planMission(user, body) : await planGeneral(user, body);
  const questions = await pickQuestions(plan);
  if (questions.length === 0) {
    throw errors.conflict(plan.mode === "REVIEW" ? "Nothing is due for review right now" : "No questions available for this selection");
  }
  if (body.level && body.mode !== "REVIEW" && body.mode !== "MISSION" && body.level !== user.practiceLevel) {
    await prisma.user.update({ where: { id: user.id }, data: { practiceLevel: body.level } });
  }
  const s = await prisma.practiceSession.create({
    data: {
      userId: user.id,
      track: plan.track,
      mode: plan.mode,
      level: plan.level,
      userMissionTaskId: plan.userMissionTaskId,
      questionIds: questions.map((q) => q.id),
      totalQuestions: questions.length,
    },
  });
  return sessionResponse(s, questions, plan.cards, []);
}

async function sessionResponse(
  s: PracticeSession,
  questions: QuestionRow[],
  cards: boolean,
  answeredQuestionIds: string[],
): Promise<api.PracticeSessionResponse> {
  const rule = sessionRule(s);
  const itemIds = [...new Set(questions.map((q) => q.itemId).filter((x): x is string => !!x))];
  const cardItems = cards
    ? await prisma.item.findMany({
        where: { id: { in: itemIds } },
        include: { examples: { orderBy: { sortOrder: "asc" }, take: 1 }, equivalents: { include: { equivalent: true }, take: 1 } },
      })
    : [];
  const cardById = new Map(cardItems.map((i) => [i.id, i]));
  return {
    sessionId: s.id,
    mode: s.mode,
    track: s.track,
    level: s.level,
    hintPolicy: rule.hint,
    timeLimitSec: cards ? null : rule.timerSec,
    xpPerCorrect: practiceAnswerXp(s.level, true),
    userMissionTaskId: s.userMissionTaskId,
    startedAt: s.startedAt.toISOString(),
    questions: questions.map((q) => {
      const ci = q.itemId ? cardById.get(q.itemId) : undefined;
      return {
        ...questionPublic(q, { optionCount: rule.optionCount, fillBlankChips: rule.fillBlankChips, hint: rule.hint }, rngFor(s.id, q.id)),
        itemId: q.itemId,
        card: ci
          ? {
              item: { ...itemRef(ci), type: ci.type, difficulty: ci.difficulty },
              example: ci.examples[0] ? { id: ci.examples[0].id, sentence: ci.examples[0].sentence, translation: ci.examples[0].translation } : null,
              equivalent: ci.equivalents[0] ? itemRef(ci.equivalents[0].equivalent) : null,
            }
          : null,
      };
    }),
    answeredQuestionIds,
  };
}

async function loadSession(user: User, id: string) {
  const s = await prisma.practiceSession.findUnique({ where: { id }, include: { answers: { orderBy: { createdAt: "asc" } } } });
  if (!s || s.userId !== user.id) throw errors.notFound("Practice session");
  return s;
}

export async function getPractice(user: User, id: string): Promise<api.PracticeSessionResponse> {
  const s = await loadSession(user, id);
  const rows = await prisma.question.findMany({ where: { id: { in: s.questionIds } }, include: QUESTION_INCLUDE });
  const byId = new Map(rows.map((q) => [q.id, q]));
  const ordered = s.questionIds.map((qid) => byId.get(qid)).filter((q): q is QuestionRow => !!q);
  return sessionResponse(s, ordered, await sessionIsCards(s), s.answers.map((a) => a.questionId));
}

// ---------------------------------------------------------------------------
// Answer
// ---------------------------------------------------------------------------

export async function answerPractice(user: User, id: string, body: api.AnswerPracticeBody): Promise<api.AnswerPracticeResponse> {
  const s = await loadSession(user, id);
  if (s.endedAt) throw errors.conflict("This session is already finished");
  if (!s.questionIds.includes(body.questionId)) throw errors.badRequest("This question is not part of the session");
  if (s.answers.some((a) => a.questionId === body.questionId)) throw errors.conflict("Already answered");
  const q = await prisma.question.findUniqueOrThrow({ where: { id: body.questionId }, include: QUESTION_INCLUDE });
  const cards = await sessionIsCards(s);
  const rule = sessionRule(s);

  let isCorrect: boolean;
  let quality: number;
  if (cards && body.rating) {
    isCorrect = body.rating !== "AGAIN";
    quality = ratingToQuality(body.rating);
  } else {
    isCorrect = isAnswerCorrect(gradable(q), body);
    if (!cards && rule.timerSec && body.timeMs != null && body.timeMs > rule.timerSec * 1000 + 2000) isCorrect = false; // timed out
    quality = quizQuality(isCorrect, body.timeMs);
  }
  const xp = practiceAnswerXp(s.level, isCorrect);
  const now = new Date();

  const result = await prisma.$transaction(async (tx) => {
    let srs: api.SrsState | null = null;
    let learned = 0;
    if (q.itemId) {
      const prev = await tx.userItemProgress.findUnique({ where: { userId_itemId: { userId: user.id, itemId: q.itemId } } });
      const next = review(
        prev ? { easeFactor: prev.easeFactor, intervalDays: prev.intervalDays, repetitions: prev.repetitions, status: prev.status } : undefined,
        quality,
        now,
      );
      if (!prev || prev.status === "NEW") learned = 1;
      const data = {
        status: next.status,
        easeFactor: next.easeFactor,
        intervalDays: next.intervalDays,
        repetitions: next.repetitions,
        dueAt: next.dueAt,
        lastReviewedAt: now,
      };
      await tx.userItemProgress.upsert({
        where: { userId_itemId: { userId: user.id, itemId: q.itemId } },
        create: { userId: user.id, itemId: q.itemId, ...data, correctCount: isCorrect ? 1 : 0, wrongCount: isCorrect ? 0 : 1 },
        update: { ...data, correctCount: { increment: isCorrect ? 1 : 0 }, wrongCount: { increment: isCorrect ? 0 : 1 } },
      });
      srs = { ...data, dueAt: next.dueAt.toISOString() };
      if (next.status === "MASTERED" && prev?.status !== "MASTERED") await checkMasteryBadges(tx, user.id);
    }
    await tx.practiceAnswer.create({
      data: {
        sessionId: s.id,
        questionId: q.id,
        selectedOptionId: body.selectedOptionId ?? null,
        answerText: body.answerText ?? (body.matches ? JSON.stringify(body.matches) : body.rating ?? null),
        isCorrect,
        timeMs: body.timeMs ?? null,
      },
    });
    const sess = await tx.practiceSession.update({
      where: { id: s.id },
      data: { correctCount: { increment: isCorrect ? 1 : 0 }, xpEarned: { increment: xp } },
    });
    await bumpActivity(tx, user.id, todayOf(user), {
      answered: 1,
      correct: isCorrect ? 1 : 0,
      learned,
      minutes: body.timeMs ? Math.round(body.timeMs / 60000) : 0,
    });
    await addXp(tx, user, xp, "PRACTICE", s.id);
    await touchStreak(tx, user.id);
    let missionTask: api.TaskProgress | null = null;
    if (s.userMissionTaskId) missionTask = await advanceTask(tx, user, s.userMissionTaskId, cards ? 1 : isCorrect ? 1 : 0);
    const fresh = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
    const goal = await goalOf(tx, fresh);
    return { srs, sess, missionTask, goal };
  });

  const reveal = answerReveal(q);
  return {
    questionId: q.id,
    isCorrect,
    correctOptionId: reveal.correctOptionId,
    correctAnswer: reveal.correctAnswer,
    correctMatches: reveal.correctMatches,
    explanation: reveal.explanation,
    hint: hintFor(rule.hint, q.item?.meaningBn, "feedback"),
    item: reveal.item,
    srs: result.srs,
    xpEarned: xp,
    session: { answered: s.answers.length + 1, correct: result.sess.correctCount, total: s.totalQuestions, xpEarned: result.sess.xpEarned },
    goal: result.goal,
    missionTask: result.missionTask,
  };
}

// ---------------------------------------------------------------------------
// Finish
// ---------------------------------------------------------------------------

export async function finishPractice(user: User, id: string): Promise<api.PracticeSummary> {
  const s0 = await loadSession(user, id);
  let finishBonusXp = 0;
  let missionTask: api.TaskProgress | null = null;
  if (!s0.endedAt) {
    await prisma.$transaction(async (tx) => {
      finishBonusXp = s0.answers.length > 0 ? XP.sessionFinish : 0;
      await tx.practiceSession.update({ where: { id: s0.id }, data: { endedAt: new Date(), xpEarned: { increment: finishBonusXp } } });
      await addXp(tx, user, finishBonusXp, "PRACTICE", s0.id);
      if (s0.answers.length > 0) await awardBadge(tx, user.id, "FIRST_PRACTICE");
      await touchStreak(tx, user.id);
    });
  } else {
    finishBonusXp = s0.answers.length > 0 ? XP.sessionFinish : 0;
  }
  if (s0.userMissionTaskId) missionTask = await prisma.$transaction((tx) => advanceTask(tx, user, s0.userMissionTaskId!, 0));

  const s = await loadSession(user, id);
  const fresh = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  const qs = await prisma.question.findMany({ where: { id: { in: s.answers.map((a) => a.questionId) } }, include: { item: true } });
  const qById = new Map(qs.map((q) => [q.id, q]));
  const itemIds = [...new Set(qs.map((q) => q.itemId).filter((x): x is string => !!x))];
  const prog = await prisma.userItemProgress.findMany({ where: { userId: user.id, itemId: { in: itemIds } } });
  const pById = new Map(prog.map((p) => [p.itemId, p]));
  const items: api.PracticeSummary["items"] = [];
  for (const a of s.answers) {
    const q = qById.get(a.questionId);
    if (!q?.item) continue;
    const p = pById.get(q.item.id);
    items.push({
      item: itemRef(q.item),
      isCorrect: a.isCorrect,
      status: p?.status ?? "NEW",
      intervalDays: p?.intervalDays ?? 0,
      dueAt: (p?.dueAt ?? new Date()).toISOString(),
    });
  }
  const streakBonus = await prisma.xpEvent.aggregate({
    where: { userId: user.id, source: "STREAK_BONUS", createdAt: { gte: s.startedAt } },
    _sum: { amount: true },
  });
  const streakBonusXp = streakBonus._sum.amount ?? 0;
  const streak = streakOf(fresh);
  const masteredCount = prog.filter((p) => p.status === "MASTERED" && p.lastReviewedAt && p.lastReviewedAt >= s.startedAt).length;
  const ended = s.endedAt ?? new Date();
  return {
    sessionId: s.id,
    mode: s.mode,
    track: s.track,
    level: s.level,
    total: s.totalQuestions,
    answered: s.answers.length,
    correct: s.correctCount,
    accuracy: accuracy(s.correctCount, s.answers.length),
    xpEarned: s.xpEarned + streakBonusXp,
    finishBonusXp,
    streakBonusXp,
    masteredCount,
    durationSec: Math.max(0, Math.round((ended.getTime() - s.startedAt.getTime()) / 1000)),
    items,
    streak: { ...streak, extendedToday: streak.todayCounted },
    goal: await goalOf(prisma, fresh),
    xp: xpLevelInfo(fresh.xp),
    leveledUp: levelFromXp(fresh.xp) > levelFromXp(fresh.xp - s.xpEarned - streakBonusXp),
    missionTask,
  };
}
