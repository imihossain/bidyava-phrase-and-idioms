import { prisma } from "@phrase/db";
import { AdminItemPatch } from "@phrase/shared/api";
import { errors, json, readJson, route } from "@/lib/http";
import { requireStaff } from "@/lib/session";
import { ADMIN_ITEM_INCLUDE, adminItem, setEquivalents, setExamples, uniqueSlug } from "@/lib/services/admin";

export const GET = route<{ id: string }>(async (req, { id }) => {
  await requireStaff(req);
  const it = await prisma.item.findFirst({ where: { OR: [{ id }, { slug: id }] }, include: ADMIN_ITEM_INCLUDE });
  if (!it) throw errors.notFound("Item");
  return json(adminItem(it));
});

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  await requireStaff(req);
  const b = await readJson(req, AdminItemPatch);
  const { examples, equivalentIds, slug, ...data } = b;
  await prisma.$transaction(async (tx) => {
    await tx.item.update({ where: { id }, data: { ...data, ...(slug ? { slug: await uniqueSlug(tx, slug, id) } : {}) } });
    if (examples) await setExamples(tx, id, examples);
    if (equivalentIds) await setEquivalents(tx, id, equivalentIds);
  });
  return json(adminItem(await prisma.item.findUniqueOrThrow({ where: { id }, include: ADMIN_ITEM_INCLUDE })));
});

/** Hard delete (progress, examples, mission links cascade; questions keep with itemId = null). Prefer status ARCHIVED. */
export const DELETE = route<{ id: string }>(async (req, { id }) => {
  await requireStaff(req);
  await prisma.item.delete({ where: { id } });
  return json({ ok: true as const });
});
