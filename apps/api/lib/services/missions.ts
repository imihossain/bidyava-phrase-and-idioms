/**
 * Missions (PLAN §6.4): join, lazy day rollover, today's tasks, task progress, day/mission completion,
 * certificate issue on completion.
 */
import { prisma, type Prisma, type User } from "@phrase/db";
import {
  accuracy,
  dateToDay,
  dayToDate,
  generateCertificateCode,
  graceLeft,
  missionCompleteXp,
  nextUnlock,
  planUserMissionDays,
  playableDay,
  rolloverMission,
  taskProgress,
  type PlannedDay,
} from "@phrase/core";
import type { api } from "@phrase/shared";
import { errors } from "../http";
import { addXp, awardBadge, awardBadgeId, todayOf, touchStreak, tzOf, type Tx } from "./common";

export const USER_MISSION_INCLUDE = {
  mission: { include: { badge: true } },
  certificate: { select: { id: true } },
  days: {
    orderBy: { dayNumber: "asc" },
    include: {
      missionDay: true,
      tasks: { include: { missionTask: { include: { exam: { select: { id: true, slug: true } } } } } },
    },
  },
} satisfies Prisma.UserMissionInclude;
export type UserMissionRow = Prisma.UserMissionGetPayload<{ include: typeof USER_MISSION_INCLUDE }>;
type Db = Tx | typeof prisma;

export const missionRef = (m: UserMissionRow["mission"] | Prisma.MissionGetPayload<object>): api.MissionRef => ({
  id: m.id,
  slug: m.slug,
  titleEn: m.titleEn,
  titleBn: m.titleBn,
  durationDays: m.durationDays,
  track: m.track,
  difficulty: m.difficulty,
  graceDays: m.graceDays,
  xpReward: m.xpReward,
  coverImage: m.coverImage,
});

const planned = (um: UserMissionRow): (PlannedDay & { id: string })[] =>
  um.days.map((d) => ({ id: d.id, dayNumber: d.dayNumber, unlocksOn: dateToDay(d.unlocksOn), status: d.status }));

/** Apply midnight rollover (unlock / miss / fail). Idempotent; returns the fresh row. */
export async function syncUserMission(db: Db, um: UserMissionRow, user: Pick<User, "timezone">): Promise<UserMissionRow> {
  if (um.status !== "ACTIVE") return um;
  const today = todayOf(user);
  const r = rolloverMission(planned(um), today, um.mission.graceDays, um.missedDays);
  const changed = [...r.newlyUnlocked, ...r.newlyMissed];
  if (!changed.length && r.currentDay === um.currentDay && !r.failed) return um;
  for (const d of r.days) {
    const before = um.days.find((x) => x.dayNumber === d.dayNumber)!;
    if (before.status !== d.status) await db.userMissionDay.update({ where: { id: before.id }, data: { status: d.status } });
  }
  await db.userMission.update({
    where: { id: um.id },
    data: { missedDays: r.missedDays, currentDay: r.currentDay, ...(r.failed ? { status: "FAILED" } : {}) },
  });
  return db.userMission.findUniqueOrThrow({ where: { id: um.id }, include: USER_MISSION_INCLUDE });
}

export async function loadUserMission(db: Db, id: string, user: User, sync = true): Promise<UserMissionRow> {
  const um = await db.userMission.findUnique({ where: { id }, include: USER_MISSION_INCLUDE });
  if (!um || um.userId !== user.id) throw errors.notFound("Mission run");
  return sync ? syncUserMission(db, um, user) : um;
}

function userTask(t: UserMissionRow["days"][number]["tasks"][number], um: UserMissionRow): api.UserTask {
  const mt = t.missionTask;
  return {
    id: t.id,
    missionTaskId: mt.id,
    type: mt.type,
    titleEn: mt.titleEn,
    titleBn: mt.titleBn,
    targetCount: mt.targetCount,
    progress: t.progress,
    completed: t.completed,
    completedAt: t.completedAt?.toISOString() ?? null,
    examId: mt.exam?.id ?? mt.examId ?? null,
    examSlug: mt.exam?.slug ?? null,
    practice:
      mt.type === "EXAM"
        ? null
        : {
            mode: "MISSION",
            track: um.mission.track,
            count: Math.min(50, Math.max(1, mt.targetCount - t.progress)),
            userMissionTaskId: t.id,
          },
  };
}

function todaySummary(d: UserMissionRow["days"][number], um: UserMissionRow, isCatchUp: boolean): api.TodaySummary {
  const tasks = d.tasks.slice().sort((a, b) => a.missionTask.sortOrder - b.missionTask.sortOrder).map((t) => userTask(t, um));
  return {
    dayNumber: d.dayNumber,
    status: d.status,
    titleEn: d.missionDay.titleEn,
    titleBn: d.missionDay.titleBn,
    isCatchUp,
    tasksDone: tasks.filter((t) => t.completed).length,
    tasksTotal: tasks.length,
    tasks,
  };
}

/** The playable day row (catch-up first), or null. */
export function playableRow(um: UserMissionRow, user: Pick<User, "timezone">) {
  if (um.status !== "ACTIVE") return null;
  const p = playableDay(planned(um), todayOf(user));
  if (!p) return null;
  return { row: um.days.find((d) => d.id === p.id)!, isCatchUp: p.isCatchUp };
}

export function userMissionSummary(um: UserMissionRow, user: Pick<User, "timezone">): api.UserMissionSummary {
  const p = playableRow(um, user);
  const nu = um.status === "ACTIVE" ? nextUnlock(planned(um), tzOf(user)) : null;
  return {
    id: um.id,
    mission: missionRef(um.mission),
    status: um.status,
    currentDay: um.currentDay,
    missedDays: um.missedDays,
    graceLeft: graceLeft(um.mission.graceDays, um.missedDays),
    daysCompleted: um.days.filter((d) => d.status === "COMPLETED").length,
    startedAt: um.startedAt.toISOString(),
    completedAt: um.completedAt?.toISOString() ?? null,
    days: um.days.map((d) => ({
      dayNumber: d.dayNumber,
      status: d.status,
      unlocksOn: dateToDay(d.unlocksOn),
      completedAt: d.completedAt?.toISOString() ?? null,
      titleEn: d.missionDay.titleEn,
      titleBn: d.missionDay.titleBn,
    })),
    today: p ? todaySummary(p.row, um, p.isCatchUp) : null,
    nextUnlock: nu ? { dayNumber: nu.dayNumber, unlocksAt: nu.unlocksAt.toISOString() } : null,
    certificateId: um.certificate?.id ?? null,
  };
}

// ---------------------------------------------------------------------------
// Join / abandon / restart
// ---------------------------------------------------------------------------

export async function joinMission(user: User, missionIdOrSlug: string): Promise<{ run: UserMissionRow; created: boolean }> {
  const mission = await prisma.mission.findFirst({
    where: { OR: [{ id: missionIdOrSlug }, { slug: missionIdOrSlug }], status: "PUBLISHED" },
    include: { days: { orderBy: { dayNumber: "asc" }, include: { tasks: true } } },
  });
  if (!mission) throw errors.notFound("Mission");
  if (!mission.days.length) throw errors.conflict("This mission has no days yet");
  const existing = await prisma.userMission.findFirst({ where: { userId: user.id, missionId: mission.id, status: "ACTIVE" } });
  if (existing) return { run: await loadUserMission(prisma, existing.id, user), created: false };
  return { run: await createRun(user, mission), created: true };
}

async function createRun(
  user: User,
  mission: Prisma.MissionGetPayload<{ include: { days: { include: { tasks: true } } } }>,
): Promise<UserMissionRow> {
  const plan = planUserMissionDays(todayOf(user), mission.days.length);
  const id = await prisma.$transaction(async (tx) => {
    const um = await tx.userMission.create({ data: { userId: user.id, missionId: mission.id, status: "ACTIVE", currentDay: 1 } });
    for (const p of plan) {
      const md = mission.days[p.dayNumber - 1];
      await tx.userMissionDay.create({
        data: {
          userMissionId: um.id,
          missionDayId: md.id,
          dayNumber: p.dayNumber,
          unlocksOn: dayToDate(p.unlocksOn),
          status: p.status,
          tasks: { create: md.tasks.map((t) => ({ missionTaskId: t.id })) },
        },
      });
    }
    return um.id;
  });
  return loadUserMission(prisma, id, user, false);
}

export async function abandonRun(user: User, id: string) {
  const um = await loadUserMission(prisma, id, user);
  if (um.status !== "ACTIVE") throw errors.conflict("Only an active mission can be abandoned");
  await prisma.userMission.update({ where: { id }, data: { status: "ABANDONED" } });
  return loadUserMission(prisma, id, user, false);
}

export async function restartRun(user: User, id: string) {
  const um = await loadUserMission(prisma, id, user);
  if (um.status === "COMPLETED") throw errors.conflict("This mission is already completed — join it again from the mission page");
  if (um.status === "ACTIVE") await prisma.userMission.update({ where: { id }, data: { status: "ABANDONED" } });
  const mission = await prisma.mission.findUniqueOrThrow({
    where: { id: um.missionId },
    include: { days: { orderBy: { dayNumber: "asc" }, include: { tasks: true } } },
  });
  return createRun(user, mission);
}

// ---------------------------------------------------------------------------
// Progress
// ---------------------------------------------------------------------------

/**
 * Add `add` to a user mission task. Only counts while the run is ACTIVE and the task's day is playable
 * (unlocked, not completed). Completes the day (+day XP, streak) and the mission (+XP, badge, certificate).
 */
export async function advanceTask(tx: Tx, user: User, userMissionTaskId: string, add: number): Promise<api.TaskProgress | null> {
  const t = await tx.userMissionTask.findUnique({
    where: { id: userMissionTaskId },
    include: { missionTask: true, userMissionDay: { include: { userMission: { include: { certificate: true } } } } },
  });
  if (!t || t.userMissionDay.userMission.userId !== user.id) return null;
  const day = t.userMissionDay;
  const um = day.userMission;
  const base: api.TaskProgress = {
    id: t.id,
    type: t.missionTask.type,
    progress: t.progress,
    targetCount: t.missionTask.targetCount,
    completed: t.completed,
    dayCompleted: false,
    missionCompleted: um.status === "COMPLETED",
    certificateId: um.certificate?.id ?? null,
  };
  const playable = (day.status === "AVAILABLE" || day.status === "MISSED") && dateToDay(day.unlocksOn) <= todayOf(user);
  if (um.status !== "ACTIVE" || !playable || t.completed || add <= 0) return base;

  const p = taskProgress(t.progress, add, t.missionTask.targetCount);
  await tx.userMissionTask.update({
    where: { id: t.id },
    data: { progress: p.progress, completed: p.completed, completedAt: p.completed ? new Date() : null },
  });
  await tx.userMission.update({ where: { id: um.id }, data: { lastProgressAt: new Date() } });
  const out = { ...base, progress: p.progress, completed: p.completed };
  if (!p.completed) return out;

  const open = await tx.userMissionTask.count({ where: { userMissionDayId: day.id, completed: false } });
  if (open > 0) return out;
  const r = await completeDay(tx, user, day.id, um.id);
  return { ...out, dayCompleted: true, missionCompleted: r.missionCompleted, certificateId: r.certificateId };
}

async function completeDay(tx: Tx, user: User, dayId: string, userMissionId: string) {
  const day = await tx.userMissionDay.update({
    where: { id: dayId },
    data: { status: "COMPLETED", completedAt: new Date() },
    include: { missionDay: true },
  });
  await addXp(tx, user, day.missionDay.xpReward, "MISSION_DAY", userMissionId);
  await touchStreak(tx, user.id, true);
  const left = await tx.userMissionDay.count({ where: { userMissionId, status: { not: "COMPLETED" } } });
  if (left > 0) return { missionCompleted: false, certificateId: null as string | null };
  const certificateId = await completeMission(tx, user, userMissionId);
  return { missionCompleted: true, certificateId };
}

/** Mission done: status, XP, badge, certificate (in the caller's transaction). Returns the certificate id. */
export async function completeMission(tx: Tx, user: User, userMissionId: string): Promise<string> {
  const um = await tx.userMission.update({
    where: { id: userMissionId },
    data: { status: "COMPLETED", completedAt: new Date() },
    include: {
      mission: { include: { days: { include: { tasks: { include: { items: true } } } } } },
      days: true,
      certificate: true,
    },
  });
  await addXp(tx, user, missionCompleteXp(um.mission.durationDays, um.mission.xpReward), "MISSION_COMPLETE", um.id);
  await awardBadgeId(tx, user.id, um.mission.badgeId);
  if (um.certificate) return um.certificate.id;

  // stats snapshot
  const itemIds = new Set<string>();
  let examId: string | null = null;
  for (const d of um.mission.days)
    for (const t of d.tasks) {
      if (t.type === "LEARN_ITEMS") t.items.forEach((i) => itemIds.add(i.itemId));
      if (t.type === "EXAM" && t.examId) examId = t.examId;
    }
  let finalScore: number | null = null;
  let finalTotal: number | null = null;
  let acc: number | null = null;
  if (examId) {
    const best = await tx.examAttempt.findFirst({
      where: { userId: user.id, examId, status: { in: ["SUBMITTED", "EXPIRED"] }, startedAt: { gte: um.startedAt } },
      orderBy: [{ percentage: "desc" }, { score: "desc" }],
    });
    if (best) {
      finalScore = best.score;
      finalTotal = best.totalMarks;
      acc = Math.round(best.percentage ?? 0);
    }
  }
  if (acc === null) {
    const answered = await tx.practiceAnswer.count({ where: { session: { userId: user.id, userMissionTask: { userMissionDay: { userMissionId: um.id } } } } });
    const correct = await tx.practiceAnswer.count({
      where: { isCorrect: true, session: { userId: user.id, userMissionTask: { userMissionDay: { userMissionId: um.id } } } },
    });
    acc = accuracy(correct, answered);
  }
  const stats = {
    items: itemIds.size,
    accuracy: acc,
    daysDone: um.days.length,
    daysTotal: um.mission.durationDays,
    finalScore,
    finalTotal,
    difficulty: um.mission.difficulty,
  };
  let code = generateCertificateCode();
  for (let i = 0; i < 10 && (await tx.certificate.findUnique({ where: { code } })); i++) code = generateCertificateCode();
  const fresh = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
  const cert = await tx.certificate.create({
    data: {
      code,
      userId: user.id,
      userMissionId: um.id,
      holderName: (fresh.name ?? "").trim() || (fresh.email ?? "Learner").split("@")[0],
      missionTitle: um.mission.titleEn,
      track: um.mission.track,
      stats,
    },
  });
  const shortCode = `MISSION_${um.mission.durationDays}_${um.mission.track === "ENGLISH" ? "EN" : um.mission.track === "BANGLA" ? "BN" : "MIX"}`;
  if (!um.mission.badgeId) await awardBadge(tx, user.id, shortCode);
  return cert.id;
}

/** EXAM tasks: a passed exam completes matching tasks of the user's active, playable mission days. */
export async function advanceExamTasks(tx: Tx, user: User, examId: string): Promise<api.TaskProgress | null> {
  const tasks = await tx.userMissionTask.findMany({
    where: {
      completed: false,
      missionTask: { type: "EXAM", examId },
      userMissionDay: { status: { in: ["AVAILABLE", "MISSED"] }, userMission: { userId: user.id, status: "ACTIVE" } },
    },
  });
  let last: api.TaskProgress | null = null;
  for (const t of tasks) last = (await advanceTask(tx, user, t.id, 1)) ?? last;
  return last;
}

/** Hourly cron: roll over every active run. */
export async function rolloverAll(): Promise<{ checked: number; failed: number; unlocked: number }> {
  const runs = await prisma.userMission.findMany({ where: { status: "ACTIVE" }, include: { ...USER_MISSION_INCLUDE, user: true } });
  let failed = 0;
  let unlocked = 0;
  for (const r of runs) {
    const before = r.days.filter((d) => d.status !== "LOCKED").length;
    const after = await syncUserMission(prisma, r, r.user);
    if (after.status === "FAILED") failed++;
    unlocked += Math.max(0, after.days.filter((d) => d.status !== "LOCKED").length - before);
  }
  return { checked: runs.length, failed, unlocked };
}

// ---------------------------------------------------------------------------
// Catalogue
// ---------------------------------------------------------------------------

export const MISSION_LIST_INCLUDE = {
  badge: true,
  days: { orderBy: { dayNumber: "asc" }, include: { tasks: { orderBy: { sortOrder: "asc" }, include: { items: true, exam: { select: { id: true, slug: true } } } } } },
} satisfies Prisma.MissionInclude;
type MissionListRow = Prisma.MissionGetPayload<{ include: typeof MISSION_LIST_INCLUDE }>;

export async function missionSummaries(user: User | null, missions: MissionListRow[]): Promise<api.MissionSummary[]> {
  const ids = missions.map((m) => m.id);
  const runs = await prisma.userMission.groupBy({ by: ["missionId", "status"], where: { missionId: { in: ids } }, _count: { _all: true } });
  const mine = user
    ? await prisma.userMission.findMany({ where: { userId: user.id, missionId: { in: ids } }, orderBy: { startedAt: "desc" } })
    : [];
  return missions.map((m) => {
    const r = runs.filter((x) => x.missionId === m.id);
    const total = r.reduce((s, x) => s + x._count._all, 0);
    const completed = r.filter((x) => x.status === "COMPLETED").reduce((s, x) => s + x._count._all, 0);
    const my = mine.find((x) => x.missionId === m.id);
    const items = new Set(m.days.flatMap((d) => d.tasks.filter((t) => t.type === "LEARN_ITEMS").flatMap((t) => t.items.map((i) => i.itemId))));
    return {
      ...missionRef(m),
      descriptionEn: m.descriptionEn,
      descriptionBn: m.descriptionBn,
      badge: m.badge ? { id: m.badge.id, code: m.badge.code, nameEn: m.badge.nameEn, nameBn: m.badge.nameBn, icon: m.badge.icon } : null,
      itemCount: items.size,
      joinedCount: total,
      completionRate: total ? Math.round((completed / total) * 100) : 0,
      myRun: my ? { userMissionId: my.id, status: my.status, currentDay: my.currentDay } : null,
    };
  });
}

export function missionDays(m: MissionListRow): api.MissionDetail["days"] {
  return m.days.map((d) => ({
    dayNumber: d.dayNumber,
    titleEn: d.titleEn,
    titleBn: d.titleBn,
    xpReward: d.xpReward,
    tasks: d.tasks.map((t) => ({
      id: t.id,
      type: t.type,
      titleEn: t.titleEn,
      titleBn: t.titleBn,
      targetCount: t.targetCount,
      examId: t.examId,
      examSlug: t.exam?.slug ?? null,
      sortOrder: t.sortOrder,
    })),
  }));
}
