import { prisma } from "@phrase/db";
import { AdminMissionPatch } from "@phrase/shared/api";
import { errors, json, readJson, route } from "@/lib/http";
import { requireStaff } from "@/lib/session";
import { ADMIN_MISSION_INCLUDE, adminMission, missionRuns, replaceMissionDays } from "@/lib/services/admin";

async function find(id: string) {
  const m = await prisma.mission.findFirst({ where: { OR: [{ id }, { slug: id }] }, include: ADMIN_MISSION_INCLUDE });
  if (!m) throw errors.notFound("Mission");
  return m;
}
const view = async (m: Awaited<ReturnType<typeof find>>) => adminMission(m, (await missionRuns([m.id]))(m.id));

export const GET = route<{ id: string }>(async (req, { id }) => {
  await requireStaff(req);
  return json(await view(await find(id)));
});

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  await requireStaff(req);
  const cur = await find(id);
  const { days, ...data } = await readJson(req, AdminMissionPatch);
  await prisma.$transaction(async (tx) => {
    await tx.mission.update({ where: { id: cur.id }, data });
    if (days) await replaceMissionDays(tx, cur.id, days);
  });
  return json(await view(await find(cur.id)));
});

/** 409 once anyone has joined (archive instead). */
export const DELETE = route<{ id: string }>(async (req, { id }) => {
  await requireStaff(req);
  const cur = await find(id);
  const runs = await prisma.userMission.count({ where: { missionId: cur.id } });
  if (runs > 0) throw errors.conflict("Mission has learners — set status ARCHIVED instead");
  await prisma.mission.delete({ where: { id: cur.id } });
  return json({ ok: true as const });
});
