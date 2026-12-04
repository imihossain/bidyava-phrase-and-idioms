import { json, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { joinMission, userMissionSummary } from "@/lib/services/missions";

/** Join (201). Joining a mission you are already running returns that run (200). */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser(req);
  const r = await joinMission(user, id);
  return json(userMissionSummary(r.run, user), r.created ? 201 : 200);
});
