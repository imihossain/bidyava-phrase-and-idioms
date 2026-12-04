import { prisma } from "@phrase/db";
import { MissionListQuery } from "@phrase/shared/api";
import { json, readQuery, route } from "@/lib/http";
import { getUser } from "@/lib/session";
import { MISSION_LIST_INCLUDE, missionSummaries } from "@/lib/services/missions";

export const GET = route(async (req) => {
  const q = readQuery(req, MissionListQuery);
  const user = await getUser(req);
  const missions = await prisma.mission.findMany({
    where: { status: "PUBLISHED", ...(q.track ? { track: q.track } : {}), ...(q.duration ? { durationDays: q.duration } : {}) },
    include: MISSION_LIST_INCLUDE,
    orderBy: [{ durationDays: "asc" }, { createdAt: "asc" }],
  });
  return json({ items: await missionSummaries(user, missions) });
});
