import { json, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { abandonRun, userMissionSummary } from "@/lib/services/missions";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser(req);
  return json(userMissionSummary(await abandonRun(user, id), user));
});
