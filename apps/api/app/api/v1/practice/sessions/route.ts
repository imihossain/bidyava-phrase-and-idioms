import { StartPracticeBody } from "@phrase/shared/api";
import { json, readJson, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { startPractice } from "@/lib/services/practice";

export const POST = route(async (req) => {
  const user = await requireUser(req);
  return json(await startPractice(user, await readJson(req, StartPracticeBody)), 201);
});
