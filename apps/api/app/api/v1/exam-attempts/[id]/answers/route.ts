import { SaveExamAnswersBody } from "@phrase/shared/api";
import { json, readJson, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { saveAnswers } from "@/lib/services/exams";

/** Autosave (upsert) answers. 410 exam.expired once time is up (the attempt is then auto-graded). */
export const PUT = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser(req);
  return json(await saveAnswers(user, id, await readJson(req, SaveExamAnswersBody)));
});
