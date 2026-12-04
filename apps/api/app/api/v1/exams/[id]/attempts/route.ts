import { json, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { startAttempt } from "@/lib/services/exams";

/** Start an attempt (or resume the open one: 200 + resumed=true). */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const r = await startAttempt(await requireUser(req), id);
  return json(r.body, r.created ? 201 : 200);
});
