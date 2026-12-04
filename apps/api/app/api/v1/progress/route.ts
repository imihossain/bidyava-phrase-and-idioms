import { prisma } from "@phrase/db";
import { accuracy, dateToDay, lastDays, xpLevelInfo } from "@phrase/core";
import type { api } from "@phrase/shared";
import { json, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { goalOf, streakOf, todayOf } from "@/lib/services/common";

export const GET = route(async (req) => {
  const user = await requireUser(req);
  const today = todayOf(user);
  const days = lastDays(today, 105);
  const [statusCounts, bookmarked, dueNow, activityAll, sessions, attempts, missionsCompleted, certificates, badgeCount, myBadges] = await Promise.all([
    prisma.userItemProgress.groupBy({ by: ["status"], where: { userId: user.id }, _count: { _all: true } }),
    prisma.userItemProgress.count({ where: { userId: user.id, bookmarked: true } }),
    prisma.userItemProgress.count({ where: { userId: user.id, status: { not: "NEW" }, dueAt: { lte: new Date() } } }),
    prisma.dailyActivity.findMany({ where: { userId: user.id } }),
    prisma.practiceSession.count({ where: { userId: user.id } }),
    prisma.examAttempt.findMany({ where: { userId: user.id, status: { in: ["SUBMITTED", "EXPIRED"] } }, select: { passed: true } }),
    prisma.userMission.count({ where: { userId: user.id, status: "COMPLETED" } }),
    prisma.certificate.count({ where: { userId: user.id, revokedAt: null } }),
    prisma.badge.count(),
    prisma.userBadge.findMany({ where: { userId: user.id }, include: { badge: true }, orderBy: { earnedAt: "desc" } }),
  ]);
  const count = (s: string) => statusCounts.find((x) => x.status === s)?._count._all ?? 0;
  const answered = activityAll.reduce((s, a) => s + a.questionsAnswered, 0);
  const correct = activityAll.reduce((s, a) => s + a.correctAnswers, 0);
  const byDay = new Map(activityAll.map((a) => [dateToDay(a.date), a]));
  const goal = Math.max(1, user.dailyGoal);
  const heatmap = days.map((d) => {
    const a = byDay.get(d);
    const q = a?.questionsAnswered ?? 0;
    const xp = a?.xp ?? 0;
    const r = q / goal;
    const intensity = q === 0 && xp === 0 ? 0 : r < 0.5 ? 1 : r < 1 ? 2 : r < 2 ? 3 : 4;
    return { date: d, xp, questions: q, intensity };
  });
  const body: api.ProgressResponse = {
    xp: xpLevelInfo(user.xp),
    streak: streakOf(user, today),
    goal: await goalOf(prisma, user, today),
    totals: {
      itemsSeen: count("LEARNING") + count("REVIEW") + count("MASTERED"),
      learning: count("LEARNING"),
      review: count("REVIEW"),
      mastered: count("MASTERED"),
      bookmarked,
      dueNow,
      questionsAnswered: answered,
      accuracy: accuracy(correct, answered),
      practiceSessions: sessions,
      examsTaken: attempts.length,
      examsPassed: attempts.filter((a) => a.passed).length,
      missionsCompleted,
      certificates,
      activeDays: activityAll.filter((a) => a.questionsAnswered > 0 || a.xp > 0).length,
    },
    heatmap,
    badges: {
      earned: myBadges.length,
      total: badgeCount,
      recent: myBadges.slice(0, 3).map((b) => ({ id: b.badge.id, code: b.badge.code, nameEn: b.badge.nameEn, nameBn: b.badge.nameBn, icon: b.badge.icon })),
    },
    memberSince: user.createdAt.toISOString(),
  };
  return json(body);
});
