import { json, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { getAttempt } from "@/lib/services/exams";

export const GET = route<{ id: string }>(async (req, { id }) => json(await getAttempt(await requireUser(req), id)));
