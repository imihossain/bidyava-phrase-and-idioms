import { prisma, type Prisma } from "@phrase/db";
import { trackLangs } from "@phrase/core";
import { ItemListQuery } from "@phrase/shared/api";
import { errors, json, pageOf, readQuery, route } from "@/lib/http";
import { getUser } from "@/lib/session";
import { ITEM_SUMMARY_INCLUDE, itemSummaries } from "@/lib/services/common";

export const GET = route(async (req) => {
  const q = readQuery(req, ItemListQuery);
  const user = await getUser(req);
  if ((q.bookmarked === "1" || q.status) && !user) throw errors.unauthorized();
  const limit = q.limit ?? 30;
  const and: Prisma.ItemWhereInput[] = [{ status: "PUBLISHED", lang: { in: trackLangs(q.track ?? user?.preferredTrack ?? "MIXED") } }];
  if (q.category) and.push({ category: { slug: q.category } });
  if (q.difficulty) and.push({ difficulty: q.difficulty });
  if (q.q) {
    and.push({
      OR: [
        { text: { contains: q.q, mode: "insensitive" } },
        { meaningEn: { contains: q.q, mode: "insensitive" } },
        { meaningBn: { contains: q.q, mode: "insensitive" } },
      ],
    });
  }
  if (user && q.bookmarked === "1") and.push({ progress: { some: { userId: user.id, bookmarked: true } } });
  if (user && q.status) {
    and.push(
      q.status === "NEW"
        ? { OR: [{ progress: { none: { userId: user.id } } }, { progress: { some: { userId: user.id, status: "NEW" } } }] }
        : { progress: { some: { userId: user.id, status: q.status } } },
    );
  }
  const rows = await prisma.item.findMany({
    where: { AND: and },
    include: ITEM_SUMMARY_INCLUDE,
    orderBy: [{ text: "asc" }, { id: "asc" }],
    take: limit + 1,
    ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
  });
  const page = pageOf(rows, limit);
  return json({ items: await itemSummaries(user?.id ?? null, page.items), nextCursor: page.nextCursor });
});
