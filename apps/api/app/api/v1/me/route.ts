import { prisma } from "@phrase/db";
import { isValidTimeZone } from "@phrase/core";
import { UpdateMeBody } from "@phrase/shared/api";
import { ApiError, json, readJson, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { meOf } from "@/lib/services/common";

export const GET = route(async (req) => json(meOf(await requireUser(req))));

export const PATCH = route(async (req) => {
  const user = await requireUser(req);
  const b = await readJson(req, UpdateMeBody);
  if (b.timezone && !isValidTimeZone(b.timezone)) {
    throw new ApiError(422, "VALIDATION", "Unknown time zone", "error.generic", undefined, [{ path: "timezone", message: "Unknown IANA time zone" }]);
  }
  const { track, ...rest } = b;
  const u = await prisma.user.update({ where: { id: user.id }, data: { ...rest, ...(track ? { preferredTrack: track } : {}) } });
  return json(meOf(u));
});

/** (+) Delete the account and everything that belongs to it (sessions, progress, attempts, missions, certificates: all cascade). */
export const DELETE = route(async (req) => {
  const user = await requireUser(req);
  await prisma.user.delete({ where: { id: user.id } });
  return json({ ok: true as const });
});
