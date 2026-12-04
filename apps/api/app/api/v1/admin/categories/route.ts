import { prisma } from "@phrase/db";
import { AdminCategoryBody } from "@phrase/shared/api";
import { json, readJson, route } from "@/lib/http";
import { requireStaff } from "@/lib/session";

const view = (c: { id: string; slug: string; nameEn: string; nameBn: string; icon: string | null; sortOrder: number; _count: { items: number } }) => ({
  id: c.id, slug: c.slug, nameEn: c.nameEn, nameBn: c.nameBn, icon: c.icon, sortOrder: c.sortOrder, itemCount: c._count.items,
});

export const GET = route(async (req) => {
  await requireStaff(req);
  const rows = await prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }], include: { _count: { select: { items: true } } } });
  return json({ items: rows.map(view) });
});

export const POST = route(async (req) => {
  await requireStaff(req);
  const b = await readJson(req, AdminCategoryBody);
  const c = await prisma.category.create({ data: { ...b, icon: b.icon ?? null }, include: { _count: { select: { items: true } } } });
  return json(view(c), 201);
});
