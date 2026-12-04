import { json, route } from "@/lib/http";
import { getUser } from "@/lib/session";
import { examDetail } from "@/lib/services/exams";

/** GET /exams/:slug (an id works too) */
export const GET = route<{ id: string }>(async (req, { id }) => json(await examDetail(await getUser(req), id)));
