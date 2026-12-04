import { prisma } from "@phrase/db";
import { json, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { USER_MISSION_INCLUDE, syncUserMission, userMissionSummary } from "@/lib/services/missions";

export const GET = route(async (req) => {
  const user = await requireUser(req);
  const runs = await prisma.userMission.findMany({
    where: { userId: user.id, status: "ACTIVE" },
    include: USER_MISSION_INCLUDE,
    orderBy: { startedAt: "desc" },
  });
  const items = [];
  for (const r of runs) {
    const s = await syncUserMission(prisma, r, user);
    if (s.status === "ACTIVE") items.push(userMissionSummary(s, user));
  }
  return json({ items });
});
