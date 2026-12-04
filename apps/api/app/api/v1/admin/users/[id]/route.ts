import { prisma } from "@phrase/db";
import { AdminUserPatch } from "@phrase/shared/api";
import { errors, json, readJson, route } from "@/lib/http";
import { requireAdmin } from "@/lib/session";
import { ADMIN_USER_INCLUDE, adminUser } from "@/lib/services/admin";

export const GET = route<{ id: string }>(async (req, { id }) => {
  await requireAdmin(req);
  const u = await prisma.user.findUnique({ where: { id }, include: ADMIN_USER_INCLUDE });
  if (!u) throw errors.notFound("User");
  return json(adminUser(u));
});

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const me = await requireAdmin(req);
  const b = await readJson(req, AdminUserPatch);
  if (b.role && me.id === id && b.role !== "ADMIN") throw errors.conflict("You can't remove your own admin role");
  return json(adminUser(await prisma.user.update({ where: { id }, data: b, include: ADMIN_USER_INCLUDE })));
});
