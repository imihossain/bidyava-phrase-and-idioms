import { prisma, Prisma } from "@phrase/db";
import { AdminBadgePatch } from "@phrase/shared/api";
import { json, readJson, route } from "@/lib/http";
import { requireStaff } from "@/lib/session";
import { ADMIN_BADGE_INCLUDE, badgeView } from "@/lib/services/admin";

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  await requireStaff(req);
  const { criteria, ...b } = await readJson(req, AdminBadgePatch);
  const row = await prisma.badge.update({
    where: { id },
    data: { ...b, ...(criteria !== undefined ? { criteria: criteria === null ? Prisma.DbNull : (criteria as Prisma.InputJsonValue) } : {}) },
    include: ADMIN_BADGE_INCLUDE,
  });
  return json(badgeView(row));
});

/** Missions using it fall back to no badge; earned copies are removed. */
export const DELETE = route<{ id: string }>(async (req, { id }) => {
  await requireStaff(req);
  await prisma.$transaction([prisma.mission.updateMany({ where: { badgeId: id }, data: { badgeId: null } }), prisma.badge.delete({ where: { id } })]);
  return json({ ok: true as const });
});
