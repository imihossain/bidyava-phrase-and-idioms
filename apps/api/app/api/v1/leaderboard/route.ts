import { XpLeaderboardQuery } from "@phrase/shared/api";
import { json, readQuery, route } from "@/lib/http";
import { getUser } from "@/lib/session";
import { xpLeaderboard } from "@/lib/services/exams";

export const GET = route(async (req) => {
  const q = readQuery(req, XpLeaderboardQuery);
  return json(await xpLeaderboard(await getUser(req), q.period ?? "week", q.limit ?? 20));
});
