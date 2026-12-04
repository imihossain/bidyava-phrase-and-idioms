import { prisma } from "@phrase/db";
import { json, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { loadUserMission, userMissionSummary } from "@/lib/services/missions";

export const GET = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser(req);
  return json(userMissionSummary(await loadUserMission(prisma, id, user), user));
});
