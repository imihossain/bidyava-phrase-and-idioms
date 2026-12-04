import { prisma } from "@phrase/db";
import { json, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { CERT_INCLUDE, certificateResponse } from "@/lib/services/certificates";

export const GET = route(async (req) => {
  const user = await requireUser(req);
  const rows = await prisma.certificate.findMany({ where: { userId: user.id }, include: CERT_INCLUDE, orderBy: { issuedAt: "desc" } });
  return json({ items: rows.map(certificateResponse) });
});
