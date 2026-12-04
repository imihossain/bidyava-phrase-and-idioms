import { json, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { restartRun, userMissionSummary } from "@/lib/services/missions";

/** Start the same mission again from day 1 (FAILED / ABANDONED, or an ACTIVE run, which is abandoned first). */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser(req);
  return json(userMissionSummary(await restartRun(user, id), user), 201);
});
