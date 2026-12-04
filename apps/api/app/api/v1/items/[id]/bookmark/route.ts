import { prisma } from "@phrase/db";
import { BookmarkBody } from "@phrase/shared/api";
import { errors, json, readJson, route } from "@/lib/http";
import { requireUser } from "@/lib/session";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser(req);
  const b = await readJson(req, BookmarkBody);
  const item = await prisma.item.findFirst({ where: { OR: [{ id }, { slug: id }] }, select: { id: true } });
  if (!item) throw errors.notFound("Item");
  const cur = await prisma.userItemProgress.findUnique({ where: { userId_itemId: { userId: user.id, itemId: item.id } } });
  const bookmarked = b.bookmarked ?? !cur?.bookmarked;
  await prisma.userItemProgress.upsert({
    where: { userId_itemId: { userId: user.id, itemId: item.id } },
    create: { userId: user.id, itemId: item.id, bookmarked },
    update: { bookmarked },
  });
  return json({ itemId: item.id, bookmarked });
});
