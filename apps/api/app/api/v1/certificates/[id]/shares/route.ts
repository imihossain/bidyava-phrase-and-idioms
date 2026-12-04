import { prisma } from "@phrase/db";
import { LogShareBody } from "@phrase/shared/api";
import { json, readJson, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { ownCertificate } from "@/lib/services/certificates";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser(req);
  const c = await ownCertificate(user.id, id);
  const b = await readJson(req, LogShareBody);
  const s = await prisma.certificateShare.create({ data: { certificateId: c.id, target: b.target, tone: b.tone ?? null } });
  return json({ id: s.id, shareCount: c._count.shares + 1 }, 201);
});
