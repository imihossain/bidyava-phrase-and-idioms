import { prisma } from "@phrase/db";
import { review } from "@phrase/core";
import { LearnedBody } from "@phrase/shared/api";
import type { api } from "@phrase/shared";
import { errors, json, readJson, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { bumpActivity, todayOf } from "@/lib/services/common";
import { advanceTask } from "@/lib/services/missions";

/** Mark an item learned (NEW → LEARNING, counts for "learn N" mission tasks) or reset it to NEW. */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser(req);
  const b = await readJson(req, LearnedBody);
  const item = await prisma.item.findFirst({ where: { OR: [{ id }, { slug: id }] }, select: { id: true } });
  if (!item) throw errors.notFound("Item");
  const learned = b.learned ?? true;
  const out = await prisma.$transaction(async (tx) => {
    const key = { userId_itemId: { userId: user.id, itemId: item.id } };
    const cur = await tx.userItemProgress.findUnique({ where: key });
    let status: api.MasteryStatus = cur?.status ?? "NEW";
    let missionTask: api.TaskProgress | null = null;
    if (learned) {
      if (!cur || cur.status === "NEW") {
        const next = review(undefined, 4, new Date());
        const data = { status: next.status, easeFactor: next.easeFactor, intervalDays: next.intervalDays, repetitions: next.repetitions, dueAt: next.dueAt, lastReviewedAt: new Date() };
        await tx.userItemProgress.upsert({ where: key, create: { userId: user.id, itemId: item.id, ...data }, update: data });
        await bumpActivity(tx, user.id, todayOf(user), { learned: 1 });
        status = next.status;
        if (b.userMissionTaskId) missionTask = await advanceTask(tx, user, b.userMissionTaskId, 1);
      } else if (b.userMissionTaskId) {
        missionTask = await advanceTask(tx, user, b.userMissionTaskId, 0);
      }
    } else if (cur) {
      await tx.userItemProgress.update({
        where: key,
        data: { status: "NEW", easeFactor: 2.5, intervalDays: 0, repetitions: 0, dueAt: new Date() },
      });
      status = "NEW";
    }
    return { status, missionTask };
  });
  return json({ itemId: item.id, status: out.status, missionTask: out.missionTask });
});
