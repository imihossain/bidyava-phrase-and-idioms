import { json, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { finishPractice } from "@/lib/services/practice";

export const POST = route<{ id: string }>(async (req, { id }) => json(await finishPractice(await requireUser(req), id)));
