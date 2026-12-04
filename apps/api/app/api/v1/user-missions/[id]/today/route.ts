import { prisma } from "@phrase/db";
import type { api } from "@phrase/shared";
import { json, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { ITEM_SUMMARY_INCLUDE, itemSummaries } from "@/lib/services/common";
import { loadUserMission, playableRow, userMissionSummary } from "@/lib/services/missions";

export const GET = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser(req);
  const um = await loadUserMission(prisma, id, user);
  const summary = userMissionSummary(um, user);
  const p = playableRow(um, user);
  // items of the playable day's LEARN task; otherwise the latest unlocked day's
  const dayRow = p?.row ?? [...um.days].reverse().find((d) => d.status !== "LOCKED") ?? um.days[0];
  const taskIds = dayRow.tasks.filter((t) => t.missionTask.type === "LEARN_ITEMS").map((t) => t.missionTaskId);
  const links = await prisma.missionTaskItem.findMany({ where: { taskId: { in: taskIds } } });
  const rows = await prisma.item.findMany({ where: { id: { in: links.map((l) => l.itemId) } }, include: ITEM_SUMMARY_INCLUDE });
  const order = new Map(links.map((l, i) => [l.itemId, i]));
  rows.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  const body: api.MissionTodayResponse = {
    userMission: summary,
    day: summary.today,
    items: await itemSummaries(user.id, rows),
    dayXp: dayRow.missionDay.xpReward,
  };
  return json(body);
});
