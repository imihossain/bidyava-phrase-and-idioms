import { json, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { getPractice } from "@/lib/services/practice";

export const GET = route<{ id: string }>(async (req, { id }) => json(await getPractice(await requireUser(req), id)));
