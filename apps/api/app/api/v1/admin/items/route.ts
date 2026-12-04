import { prisma, type Prisma } from "@phrase/db";
import { AdminItemBody, AdminItemQuery } from "@phrase/shared/api";
import { json, pageOf, readJson, readQuery, route } from "@/lib/http";
import { requireStaff } from "@/lib/session";
import { ADMIN_ITEM_INCLUDE, adminItem, setEquivalents, setExamples, slugify, uniqueSlug } from "@/lib/services/admin";

export const GET = route(async (req) => {
  await requireStaff(req);
  const q = readQuery(req, AdminItemQuery);
  const limit = q.limit ?? 50;
  const where: Prisma.ItemWhereInput = {
    ...(q.status ? { status: q.status } : {}),
    ...(q.lang ? { lang: q.lang } : {}),
    ...(q.difficulty ? { difficulty: q.difficulty } : {}),
    ...(q.category ? { OR: [{ categoryId: q.category }, { category: { slug: q.category } }] } : {}),
    ...(q.q
      ? { AND: [{ OR: [{ text: { contains: q.q, mode: "insensitive" } }, { slug: { contains: q.q } }, { meaningEn: { contains: q.q, mode: "insensitive" } }, { meaningBn: { contains: q.q } }] }] }
      : {}),
  };
  const rows = await prisma.item.findMany({
    where,
    include: ADMIN_ITEM_INCLUDE,
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    take: limit + 1,
    ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
  });
  const page = pageOf(rows, limit);
  return json({ items: page.items.map(adminItem), nextCursor: page.nextCursor });
});

export const POST = route(async (req) => {
  await requireStaff(req);
  const b = await readJson(req, AdminItemBody);
  const { examples, equivalentIds, slug, ...data } = b;
  const id = await prisma.$transaction(async (tx) => {
    const s = await uniqueSlug(tx, slug ?? slugify(b.text, b.lang));
    const it = await tx.item.create({ data: { ...data, slug: s } });
    if (examples) await setExamples(tx, it.id, examples);
    if (equivalentIds) await setEquivalents(tx, it.id, equivalentIds);
    return it.id;
  });
  return json(adminItem(await prisma.item.findUniqueOrThrow({ where: { id }, include: ADMIN_ITEM_INCLUDE })), 201);
});
