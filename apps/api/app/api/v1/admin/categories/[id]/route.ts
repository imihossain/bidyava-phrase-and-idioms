import { prisma } from "@phrase/db";
import { AdminCategoryPatch } from "@phrase/shared/api";
import { errors, json, readJson, route } from "@/lib/http";
import { requireStaff } from "@/lib/session";

const include = { _count: { select: { items: true } } } as const;
const view = (c: { id: string; slug: string; nameEn: string; nameBn: string; icon: string | null; sortOrder: number; _count: { items: number } }) => ({
  id: c.id, slug: c.slug, nameEn: c.nameEn, nameBn: c.nameBn, icon: c.icon, sortOrder: c.sortOrder, itemCount: c._count.items,
});

export const GET = route<{ id: string }>(async (req, { id }) => {
  await requireStaff(req);
  const c = await prisma.category.findUnique({ where: { id }, include });
  if (!c) throw errors.notFound("Category");
  return json(view(c));
});

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  await requireStaff(req);
  const b = await readJson(req, AdminCategoryPatch);
  return json(view(await prisma.category.update({ where: { id }, data: b, include })));
});

/** 409 while items still use the category. */
export const DELETE = route<{ id: string }>(async (req, { id }) => {
  await requireStaff(req);
  const n = await prisma.item.count({ where: { categoryId: id } });
  if (n > 0) throw errors.conflict(`${n} items still use this category`);
  await prisma.category.delete({ where: { id } });
  return json({ ok: true as const });
});
