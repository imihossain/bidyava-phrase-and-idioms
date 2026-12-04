import { prisma } from "@phrase/db";
import { PushTokenBody } from "@phrase/shared/api";
import { json, readJson, route } from "@/lib/http";
import { requireUser } from "@/lib/session";

export const POST = route(async (req) => {
  const user = await requireUser(req);
  const b = await readJson(req, PushTokenBody);
  await prisma.pushToken.upsert({
    where: { token: b.token },
    create: { userId: user.id, token: b.token, platform: b.platform },
    update: { userId: user.id, platform: b.platform },
  });
  return json({ ok: true as const });
});
