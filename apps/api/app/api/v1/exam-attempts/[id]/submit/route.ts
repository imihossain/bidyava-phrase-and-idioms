import { z } from "zod";
import { ExamAnswerInput } from "@phrase/shared/api";
import { json, readJson, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { submitAttempt } from "@/lib/services/exams";

/** Optional body `{ answers }` saves last answers first. Idempotent: a graded attempt is returned as is. */
const Body = z.object({ answers: z.array(ExamAnswerInput).max(200).optional() });

export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser(req);
  const b = await readJson(req, Body);
  return json(await submitAttempt(user, id, b.answers?.length ? { answers: b.answers } : null));
});
