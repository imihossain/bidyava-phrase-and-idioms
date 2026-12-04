import { prisma } from "@phrase/db";
import { pickDaily, trackLangs, xpLevelInfo } from "@phrase/core";
import type { api } from "@phrase/shared";
import { json, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { firstName, goalOf, itemRef, itemSummary, streakOf, todayOf } from "@/lib/services/common";
import { examSummaries } from "@/lib/services/exams";
import { USER_MISSION_INCLUDE, syncUserMission, userMissionSummary } from "@/lib/services/missions";

export const GET = route(async (req) => {
  const user = await requireUser(req);
  const today = todayOf(user);
  const langs = trackLangs(user.preferredTrack);

  const dueCount = await prisma.userItemProgress.count({
    where: { userId: user.id, status: { not: "NEW" }, dueAt: { lte: new Date() }, item: { status: "PUBLISHED", lang: { in: langs } } },
  });

  let activeMission: api.UserMissionSummary | null = null;
  const runs = await prisma.userMission.findMany({
    where: { userId: user.id, status: "ACTIVE" },
    include: USER_MISSION_INCLUDE,
    orderBy: [{ lastProgressAt: { sort: "desc", nulls: "last" } }, { startedAt: "desc" }],
  });
  for (const r of runs) {
    const s = await syncUserMission(prisma, r, user);
    if (s.status === "ACTIVE") {
      activeMission = userMissionSummary(s, user);
      break;
    }
  }

  const exams = await prisma.exam.findMany({
    where: { status: "PUBLISHED", track: { in: [user.preferredTrack, "MIXED"] } },
    include: { questions: { select: { marks: true, question: { select: { type: true } } } } },
    orderBy: { createdAt: "asc" },
  });
  const order = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];
  const summaries = (await examSummaries(user, exams))
    .filter((e) => !e.locked && !e.myBest?.passed)
    .sort(
      (a, b) =>
        Number(b.track === user.preferredTrack) - Number(a.track === user.preferredTrack) ||
        Math.abs(order.indexOf(a.difficulty) - order.indexOf(user.level)) - Math.abs(order.indexOf(b.difficulty) - order.indexOf(user.level)),
    );
  const suggestedExam = summaries.find((e) => e.inProgressAttemptId) ?? summaries[0] ?? null;

  let dailyItem: api.HomeResponse["dailyItem"] = null;
  const pool = await prisma.item.findMany({ where: { status: "PUBLISHED", lang: { in: langs } }, select: { id: true }, orderBy: { id: "asc" } });
  if (pool.length) {
    const id = pool[pickDaily(`${user.id}:${today}`, pool.length)].id;
    const it = await prisma.item.findUniqueOrThrow({ where: { id }, include: { category: true, equivalents: { include: { equivalent: true }, take: 1 } } });
    const p = await prisma.userItemProgress.findUnique({ where: { userId_itemId: { userId: user.id, itemId: id } } });
    dailyItem = { ...itemSummary(it, p), equivalent: it.equivalents[0] ? itemRef(it.equivalents[0].equivalent) : null };
  }

  const unreadBadges = await prisma.userBadge.count({ where: { userId: user.id, earnedAt: { gte: new Date(Date.now() - 86400_000) } } });

  const body: api.HomeResponse = {
    user: {
      id: user.id,
      name: user.name,
      firstName: firstName(user.name),
      image: user.image,
      track: user.preferredTrack,
      uiLang: user.uiLang,
      voice: user.voice,
      timezone: user.timezone,
      practiceLevel: user.practiceLevel,
    },
    xp: xpLevelInfo(user.xp),
    streak: streakOf(user),
    goal: await goalOf(prisma, user, today),
    dueCount,
    activeMission,
    suggestedExam,
    dailyItem,
    unreadBadges,
  };
  return json(body);
});
