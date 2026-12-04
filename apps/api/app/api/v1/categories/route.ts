import { prisma } from "@phrase/db";
import { trackLangs } from "@phrase/core";
import { CategoriesQuery } from "@phrase/shared/api";
import { json, readQuery, route } from "@/lib/http";
import { getUser } from "@/lib/session";

export const GET = route(async (req) => {
  const q = readQuery(req, CategoriesQuery);
  const user = await getUser(req);
  const langs = trackLangs(q.track ?? user?.preferredTrack ?? "MIXED");
  const cats = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
    include: { _count: { select: { items: { where: { status: "PUBLISHED", lang: { in: langs } } } } } },
  });
  // per-user learned (left NEW) and mastered counts, same item filter as itemCount
  const learned = new Map<string, number>();
  const mastered = new Map<string, number>();
  if (user) {
    const rows = await prisma.userItemProgress.findMany({
      where: { userId: user.id, status: { not: "NEW" }, item: { status: "PUBLISHED", lang: { in: langs }, categoryId: { not: null } } },
      select: { status: true, item: { select: { categoryId: true } } },
    });
    for (const r of rows) {
      const c = r.item.categoryId!;
      learned.set(c, (learned.get(c) ?? 0) + 1);
      if (r.status === "MASTERED") mastered.set(c, (mastered.get(c) ?? 0) + 1);
    }
  }
  return json({
    items: cats.map((c) => ({
      id: c.id,
      slug: c.slug,
      nameEn: c.nameEn,
      nameBn: c.nameBn,
      icon: c.icon,
      sortOrder: c.sortOrder,
      itemCount: c._count.items,
      learnedCount: learned.get(c.id) ?? 0,
      masteredCount: mastered.get(c.id) ?? 0,
    })),
  });
});
