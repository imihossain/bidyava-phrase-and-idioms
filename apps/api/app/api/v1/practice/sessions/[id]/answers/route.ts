import { AnswerPracticeBody } from "@phrase/shared/api";
import { json, readJson, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { answerPractice } from "@/lib/services/practice";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser(req);
  return json(await answerPractice(user, id, await readJson(req, AnswerPracticeBody)));
});
