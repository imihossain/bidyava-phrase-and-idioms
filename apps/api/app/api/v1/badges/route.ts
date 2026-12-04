import { prisma } from "@phrase/db";
import { json, route } from "@/lib/http";
import { requireUser } from "@/lib/session";

export const GET = route(async (req) => {
  const user = await requireUser(req);
  const [badges, mine] = await Promise.all([
    prisma.badge.findMany({ orderBy: { code: "asc" } }),
    prisma.userBadge.findMany({ where: { userId: user.id } }),
  ]);
  const earnedAt = new Map(mine.map((b) => [b.badgeId, b.earnedAt]));
  const items = badges.map((b) => ({
    id: b.id,
    code: b.code,
    nameEn: b.nameEn,
    nameBn: b.nameBn,
    icon: b.icon,
    descriptionEn: b.descriptionEn,
    descriptionBn: b.descriptionBn,
    earned: earnedAt.has(b.id),
    earnedAt: earnedAt.get(b.id)?.toISOString() ?? null,
  }));
  items.sort((a, b) => Number(b.earned) - Number(a.earned));
  return json({ items, earned: mine.length, total: badges.length });
});
