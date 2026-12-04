import { LeaderboardQuery } from "@phrase/shared/api";
import { json, readQuery, route } from "@/lib/http";
import { getUser } from "@/lib/session";
import { examLeaderboard } from "@/lib/services/exams";

export const GET = route<{ id: string }>(async (req, { id }) => {
  const q = readQuery(req, LeaderboardQuery);
  return json(await examLeaderboard(await getUser(req), id, q.limit ?? 20));
});
