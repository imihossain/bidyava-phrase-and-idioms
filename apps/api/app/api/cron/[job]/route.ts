/** Scheduled jobs (Vercel cron / any scheduler). `Authorization: Bearer $CRON_SECRET` required. */
import { prisma } from "@phrase/db";
import { localDate, shouldResetStreak } from "@phrase/core";
import type { api } from "@phrase/shared";
import { env } from "@/lib/env";
import { errors, json, route } from "@/lib/http";
import { pushToUser } from "@/lib/push";
import { streakStateOf, tzOf } from "@/lib/services/common";
import { expireAttempts } from "@/lib/services/exams";
import { rolloverAll } from "@/lib/services/missions";

async function streaksDaily() {
  const users = await prisma.user.findMany({
    where: { currentStreak: { gt: 0 } },
    select: { id: true, timezone: true, currentStreak: true, longestStreak: true, lastActiveOn: true },
  });
  let reset = 0;
  let reminded = 0;
  for (const u of users) {
    const today = localDate(new Date(), tzOf(u));
    if (shouldResetStreak(streakStateOf(u), today)) {
      await prisma.user.update({ where: { id: u.id }, data: { currentStreak: 0 } });
      reset++;
    } else if (u.lastActiveOn && localDate(u.lastActiveOn, "UTC") !== today) {
      const r = await pushToUser(u.id, "🔥 Keep your streak", `Your ${u.currentStreak}-day streak ends tonight — a few questions keep it alive.`, { type: "streak" });
      if (r.sent) reminded++;
    }
  }
  return { checked: users.length, reset, reminded };
}

const JOBS: Record<string, () => Promise<Record<string, number>>> = {
  "missions-hourly": rolloverAll,
  "streaks-daily": streaksDaily,
  "expire-attempts": async () => ({ expired: await expireAttempts() }),
};

async function run(req: Request, job: string) {
  const auth = req.headers.get("authorization") ?? "";
  if (!env.cronSecret || auth !== `Bearer ${env.cronSecret}`) throw errors.unauthorized();
  const fn = JOBS[job];
  if (!fn) throw errors.notFound("Job");
  const processed = await fn();
  const body: api.CronResponse = { ok: true, job, processed, ranAt: new Date().toISOString() };
  return json(body);
}

export const GET = route<{ job: string }>(async (req, { job }) => run(req, job));
export const POST = GET;
