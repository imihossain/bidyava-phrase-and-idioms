import { prisma, type Prisma } from "@phrase/db";
import { AdminListQuery, AdminMissionBody } from "@phrase/shared/api";
import { errors, json, pageOf, readJson, readQuery, route } from "@/lib/http";
import { requireStaff } from "@/lib/session";
import { ADMIN_MISSION_INCLUDE, adminMission, adminMissionBase, missionRuns, replaceMissionDays } from "@/lib/services/admin";

export const GET = route(async (req) => {
  await requireStaff(req);
  const q = readQuery(req, AdminListQuery);
  const limit = q.limit ?? 50;
  const where: Prisma.MissionWhereInput = {
    ...(q.status ? { status: q.status } : {}),
    ...(q.q ? { OR: [{ titleEn: { contains: q.q, mode: "insensitive" } }, { titleBn: { contains: q.q } }, { slug: { contains: q.q } }] } : {}),
  };
  const rows = await prisma.mission.findMany({
    where,
    include: { _count: { select: { days: true } } },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: limit + 1,
    ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
  });
  const page = pageOf(rows, limit);
  const runs = await missionRuns(page.items.map((m) => m.id));
  return json({ items: page.items.map((m) => ({ ...adminMissionBase(m, runs(m.id)), dayCount: m._count.days })), nextCursor: page.nextCursor });
});

export const POST = route(async (req) => {
  await requireStaff(req);
  const { days, ...data } = await readJson(req, AdminMissionBody);
  if (await prisma.mission.findUnique({ where: { slug: data.slug } })) throw errors.conflict("Slug already used");
  const id = await prisma.$transaction(async (tx) => {
    const m = await tx.mission.create({ data });
    if (days) await replaceMissionDays(tx, m.id, days);
    return m.id;
  });
  const m = await prisma.mission.findUniqueOrThrow({ where: { id }, include: ADMIN_MISSION_INCLUDE });
  return json(adminMission(m, (await missionRuns([id]))(id)), 201);
});
