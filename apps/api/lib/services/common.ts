/**
 * Shared server logic: user day/goal/streak views, XP + DailyActivity + streak bookkeeping, badges, serializers.
 * Pure rules live in @phrase/core; this file only does the I/O around them.
 */
import { prisma, type Prisma, type User } from "@phrase/db";
import {
  dateToDay,
  dayCounts,
  dayToDate,
  extendStreak,
  localDate,
  streakView,
  xpLevelInfo,
  type StreakState,
} from "@phrase/core";
import type { api } from "@phrase/shared";

export type Tx = Prisma.TransactionClient;
type Db = Tx | typeof prisma;

export const tzOf = (u: Pick<User, "timezone">) => u.timezone || "Asia/Dhaka";
export const todayOf = (u: Pick<User, "timezone">, now = new Date()) => localDate(now, tzOf(u));

export function streakStateOf(u: Pick<User, "currentStreak" | "longestStreak" | "lastActiveOn">): StreakState {
  return { currentStreak: u.currentStreak, longestStreak: u.longestStreak, lastActiveOn: u.lastActiveOn ? dateToDay(u.lastActiveOn) : null };
}

export function streakOf(u: User, today = todayOf(u)): api.Streak {
  return streakView(streakStateOf(u), today);
}

export async function goalOf(db: Db, u: User, today = todayOf(u)): Promise<api.DailyGoal> {
  const a = await db.dailyActivity.findUnique({ where: { userId_date: { userId: u.id, date: dayToDate(today) } } });
  const answered = a?.questionsAnswered ?? 0;
  const target = Math.max(1, u.dailyGoal);
  return {
    date: today,
    target,
    answered,
    correct: a?.correctAnswers ?? 0,
    remaining: Math.max(0, target - answered),
    done: answered >= target,
    xpToday: a?.xp ?? 0,
  };
}

export function meOf(u: User): api.MeResponse {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    image: u.image,
    role: u.role,
    track: u.preferredTrack,
    level: u.level,
    practiceLevel: u.practiceLevel,
    dailyGoal: u.dailyGoal,
    uiLang: u.uiLang,
    voice: u.voice,
    timezone: u.timezone,
    onboarded: u.onboarded,
    reminderEnabled: u.reminderEnabled,
    reminderTime: u.reminderTime,
    notifyStreak: u.notifyStreak,
    notifyMission: u.notifyMission,
    notifyExam: u.notifyExam,
    xp: xpLevelInfo(u.xp),
    streak: streakOf(u),
    createdAt: u.createdAt.toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Activity, XP, streak
// ---------------------------------------------------------------------------

export async function bumpActivity(
  tx: Tx,
  userId: string,
  day: string,
  inc: { xp?: number; answered?: number; correct?: number; learned?: number; minutes?: number },
) {
  const data = {
    xp: inc.xp ?? 0,
    questionsAnswered: inc.answered ?? 0,
    correctAnswers: inc.correct ?? 0,
    itemsLearned: inc.learned ?? 0,
    minutes: inc.minutes ?? 0,
  };
  return tx.dailyActivity.upsert({
    where: { userId_date: { userId, date: dayToDate(day) } },
    create: { userId, date: dayToDate(day), ...data },
    update: {
      xp: { increment: data.xp },
      questionsAnswered: { increment: data.questionsAnswered },
      correctAnswers: { increment: data.correctAnswers },
      itemsLearned: { increment: data.itemsLearned },
      minutes: { increment: data.minutes },
    },
  });
}

export type XpSourceT = "PRACTICE" | "EXAM" | "MISSION_DAY" | "MISSION_COMPLETE" | "STREAK_BONUS" | "BADGE";

/** Ledger entry + cached User.xp + today's DailyActivity.xp. */
export async function addXp(tx: Tx, user: Pick<User, "id" | "timezone">, amount: number, source: XpSourceT, refId?: string | null) {
  if (amount <= 0) return 0;
  await tx.xpEvent.create({ data: { userId: user.id, amount, source, refId: refId ?? null } });
  await tx.user.update({ where: { id: user.id }, data: { xp: { increment: amount } } });
  await bumpActivity(tx, user.id, todayOf(user), { xp: amount });
  return amount;
}

export async function awardBadge(tx: Tx, userId: string, code: string): Promise<boolean> {
  const badge = await tx.badge.findUnique({ where: { code } });
  if (!badge) return false;
  const r = await tx.userBadge.createMany({ data: [{ userId, badgeId: badge.id }], skipDuplicates: true });
  return r.count > 0;
}

export async function awardBadgeId(tx: Tx, userId: string, badgeId: string | null | undefined): Promise<boolean> {
  if (!badgeId) return false;
  const r = await tx.userBadge.createMany({ data: [{ userId, badgeId }], skipDuplicates: true });
  return r.count > 0;
}

/**
 * Extend the streak when today now counts (goal reached or a mission day completed). Idempotent per day.
 * Returns whether it was extended and any +50 bonus.
 */
export async function touchStreak(tx: Tx, userId: string, missionDayCompleted = false) {
  const u = await tx.user.findUniqueOrThrow({ where: { id: userId } });
  const today = todayOf(u);
  const a = await tx.dailyActivity.findUnique({ where: { userId_date: { userId, date: dayToDate(today) } } });
  if (!dayCounts(a?.questionsAnswered ?? 0, u.dailyGoal, missionDayCompleted)) return { extended: false, bonusXp: 0 };
  const r = extendStreak(streakStateOf(u), today);
  if (!r.extended) return { extended: false, bonusXp: 0 };
  await tx.user.update({
    where: { id: userId },
    data: { currentStreak: r.currentStreak, longestStreak: r.longestStreak, lastActiveOn: dayToDate(today) },
  });
  if (r.bonusXp) await addXp(tx, u, r.bonusXp, "STREAK_BONUS");
  if (r.currentStreak >= 7) await awardBadge(tx, userId, "STREAK_7");
  if (r.currentStreak >= 30) await awardBadge(tx, userId, "STREAK_30");
  return { extended: true, bonusXp: r.bonusXp };
}

export async function checkMasteryBadges(tx: Tx, userId: string) {
  const mastered = await tx.userItemProgress.count({ where: { userId, status: "MASTERED" } });
  if (mastered >= 10) await awardBadge(tx, userId, "MASTERED_10");
  if (mastered >= 50) await awardBadge(tx, userId, "MASTERED_50");
}

// ---------------------------------------------------------------------------
// Serializers
// ---------------------------------------------------------------------------

type CategoryRow = { id: string; slug: string; nameEn: string; nameBn: string; icon: string | null };
type ItemRow = {
  id: string;
  slug: string;
  lang: "EN" | "BN";
  text: string;
  meaningEn: string;
  meaningBn: string;
};

export const categoryRef = (c: CategoryRow | null | undefined): api.CategoryRef | null =>
  c ? { id: c.id, slug: c.slug, nameEn: c.nameEn, nameBn: c.nameBn, icon: c.icon } : null;

export const itemRef = (i: ItemRow): api.ItemRef => ({
  id: i.id,
  slug: i.slug,
  lang: i.lang,
  text: i.text,
  meaningEn: i.meaningEn,
  meaningBn: i.meaningBn,
});

type ProgressRow = { status: api.MasteryStatus; bookmarked: boolean; dueAt: Date | null };

export function itemSummary(
  i: ItemRow & { type: api.ItemType; difficulty: api.Difficulty; category?: CategoryRow | null },
  p?: ProgressRow | null,
): api.ItemSummary {
  return {
    ...itemRef(i),
    type: i.type,
    difficulty: i.difficulty,
    category: categoryRef(i.category ?? null),
    progress: p ? { status: p.status, bookmarked: p.bookmarked, dueAt: p.status === "NEW" ? null : p.dueAt?.toISOString() ?? null } : null,
  };
}

export const ITEM_SUMMARY_INCLUDE = { category: true } satisfies Prisma.ItemInclude;

/** Item summaries with this user's progress, preserving order. */
export async function itemSummaries(userId: string | null, items: Prisma.ItemGetPayload<{ include: typeof ITEM_SUMMARY_INCLUDE }>[]) {
  const prog = userId
    ? await prisma.userItemProgress.findMany({ where: { userId, itemId: { in: items.map((i) => i.id) } } })
    : [];
  const byItem = new Map(prog.map((p) => [p.itemId, p]));
  return items.map((i) => itemSummary(i, byItem.get(i.id)));
}

export function firstName(name: string | null | undefined) {
  const p = (name ?? "").trim().split(/\s+/)[0];
  return p || null;
}
