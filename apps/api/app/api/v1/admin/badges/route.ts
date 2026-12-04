import { prisma, type Prisma } from "@phrase/db";
import { AdminBadgeBody } from "@phrase/shared/api";
import { errors, json, readJson, route } from "@/lib/http";
import { requireStaff } from "@/lib/session";
import { ADMIN_BADGE_INCLUDE, badgeView } from "@/lib/services/admin";

export const GET = route(async (req) => {
  await requireStaff(req);
  const rows = await prisma.badge.findMany({ orderBy: { code: "asc" }, include: ADMIN_BADGE_INCLUDE });
  return json({ items: rows.map(badgeView) });
});

export const POST = route(async (req) => {
  await requireStaff(req);
  const { criteria, ...b } = await readJson(req, AdminBadgeBody);
  if (await prisma.badge.findUnique({ where: { code: b.code } })) throw errors.conflict("Badge code already used");
  const row = await prisma.badge.create({
    data: { ...b, ...(criteria ? { criteria: criteria as Prisma.InputJsonValue } : {}) },
    include: ADMIN_BADGE_INCLUDE,
  });
  return json(badgeView(row), 201);
});
