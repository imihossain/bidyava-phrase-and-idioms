import { GenerateQuestionsBody } from "@phrase/shared/api";
import { json, readJson, route } from "@/lib/http";
import { requireStaff } from "@/lib/session";
import { generateForItems } from "@/lib/services/admin";

export const POST = route(async (req) => {
  await requireStaff(req);
  return json(await generateForItems(await readJson(req, GenerateQuestionsBody)), 201);
});
