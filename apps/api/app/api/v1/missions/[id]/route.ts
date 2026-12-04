import { prisma } from "@phrase/db";
import { errors, json, route } from "@/lib/http";
import { getUser } from "@/lib/session";
import { MISSION_LIST_INCLUDE, missionDays, missionSummaries } from "@/lib/services/missions";

/** GET /missions/:slug (an id works too) */
export const GET = route<{ id: string }>(async (req, { id }) => {
  const user = await getUser(req);
  const m = await prisma.mission.findFirst({ where: { OR: [{ slug: id }, { id }], status: "PUBLISHED" }, include: MISSION_LIST_INCLUDE });
  if (!m) throw errors.notFound("Mission");
  const [summary] = await missionSummaries(user, [m]);
  return json({ ...summary, days: missionDays(m) });
});
