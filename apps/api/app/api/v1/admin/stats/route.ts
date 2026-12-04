import { prisma } from "@phrase/db";
import { addDays, dateToDay, dayToDate, localDate } from "@phrase/core";
import type { api } from "@phrase/shared";
import { json, route } from "@/lib/http";
import { requireStaff } from "@/lib/session";

export const GET = route(async (req) => {
  await requireStaff(req);
  const today = localDate(new Date(), "Asia/Dhaka");
  const since7 = new Date(Date.now() - 7 * 86400_000);
  const from14 = addDays(today, -13);
  const [
    total, newLast7d, byTrack, items, publishedItems, categories, questions, draftQuestions, exams, missions, badges,
    itemsWithoutAudio, itemsWithoutExamples, examAttempts7d, practiceSessions7d, umGroups, certificatesIssued, certificateShares, activity, missionRows,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: since7 } } }),
    prisma.user.groupBy({ by: ["preferredTrack"], _count: { _all: true } }),
    prisma.item.count(),
    prisma.item.count({ where: { status: "PUBLISHED" } }),
    prisma.category.count(),
    prisma.question.count(),
    prisma.question.count({ where: { status: "DRAFT" } }),
    prisma.exam.count(),
    prisma.mission.count(),
    prisma.badge.count(),
    prisma.item.count({ where: { audioUrl: null } }),
    prisma.item.count({ where: { examples: { none: {} } } }),
    prisma.examAttempt.count({ where: { startedAt: { gte: since7 } } }),
    prisma.practiceSession.count({ where: { startedAt: { gte: since7 } } }),
    prisma.userMission.groupBy({ by: ["missionId", "status"], _count: { _all: true } }),
    prisma.certificate.count(),
    prisma.certificateShare.count(),
    prisma.dailyActivity.findMany({
      where: { date: { gte: dayToDate(from14) } },
      select: { userId: true, date: true, questionsAnswered: true, user: { select: { dailyGoal: true } } },
    }),
    prisma.mission.findMany({ select: { id: true, titleEn: true, titleBn: true, status: true } }),
  ]);

  const days = Array.from({ length: 14 }, (_, i) => addDays(from14, i));
  const dailyActive = days.map((date) => {
    const rows = activity.filter((a) => dateToDay(a.date) === date);
    return { date, users: rows.length, goalReached: rows.filter((a) => a.questionsAnswered >= Math.max(1, a.user.dailyGoal)).length };
  });
  const activeLast7d = new Set(activity.filter((a) => dateToDay(a.date) >= addDays(today, -6)).map((a) => a.userId)).size;

  const runsOf = (id?: string) => umGroups.filter((g) => !id || g.missionId === id);
  const count = (rows: typeof umGroups, s?: string) => rows.filter((g) => !s || g.status === s).reduce((a, g) => a + g._count._all, 0);
  const rate = (rows: typeof umGroups) => {
    const done = count(rows, "COMPLETED");
    const ended = done + count(rows, "FAILED") + count(rows, "ABANDONED");
    return ended ? Math.round((done / ended) * 100) : 0;
  };

  const body: api.AdminStatsResponse = {
    users: { total, newLast7d, activeToday: dailyActive[dailyActive.length - 1].users, activeLast7d },
    byTrack: byTrack.map((t) => ({ track: t.preferredTrack, count: t._count._all })),
    content: { items, publishedItems, categories, questions, draftQuestions, exams, missions, badges, itemsWithoutAudio, itemsWithoutExamples },
    engagement: { examAttempts7d, practiceSessions7d, missionCompletionRate: rate(runsOf()), certificatesIssued, certificateShares },
    dailyActive,
    topMissions: missionRows
      .map((m) => ({ id: m.id, titleEn: m.titleEn, titleBn: m.titleBn, status: m.status, joined: count(runsOf(m.id)), completionRate: rate(runsOf(m.id)) }))
      .sort((a, b) => b.joined - a.joined)
      .slice(0, 5),
  };
  return json(body);
});
