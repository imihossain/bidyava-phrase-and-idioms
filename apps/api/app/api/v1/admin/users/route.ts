import { prisma, type Prisma } from "@phrase/db";
import { AdminUserQuery } from "@phrase/shared/api";
import { json, pageOf, readQuery, route } from "@/lib/http";
import { requireAdmin } from "@/lib/session";
import { ADMIN_USER_INCLUDE, adminUser } from "@/lib/services/admin";

export const GET = route(async (req) => {
  await requireAdmin(req);
  const q = readQuery(req, AdminUserQuery);
  const limit = q.limit ?? 50;
  const where: Prisma.UserWhereInput = {
    ...(q.role ? { role: q.role } : {}),
    ...(q.q ? { OR: [{ email: { contains: q.q, mode: "insensitive" } }, { name: { contains: q.q, mode: "insensitive" } }] } : {}),
  };
  const rows = await prisma.user.findMany({
    where,
    include: ADMIN_USER_INCLUDE,
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: limit + 1,
    ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
  });
  const page = pageOf(rows, limit);
  return json({ items: page.items.map(adminUser), nextCursor: page.nextCursor });
});
