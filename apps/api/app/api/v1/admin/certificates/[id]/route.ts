import { prisma } from "@phrase/db";
import { normalizeCertificateCode } from "@phrase/core";
import { AdminCertificatePatch } from "@phrase/shared/api";
import { errors, json, readJson, route } from "@/lib/http";
import { requireAdmin } from "@/lib/session";
import { CERT_INCLUDE, certificateResponse } from "@/lib/services/certificates";

/** Revoke / un-revoke (ADMIN). `id` may be the id or the code. */
export const PATCH = route<{ id: string }>(async (req, { id }) => {
  await requireAdmin(req);
  const b = await readJson(req, AdminCertificatePatch);
  const code = normalizeCertificateCode(id);
  const c = await prisma.certificate.findFirst({ where: { OR: [{ id }, ...(code ? [{ code }] : [])] } });
  if (!c) throw errors.notFound("Certificate", "certificate.not_found");
  const row = await prisma.certificate.update({
    where: { id: c.id },
    data: b.revoked ? { revokedAt: c.revokedAt ?? new Date(), revokeReason: b.revokeReason ?? null } : { revokedAt: null, revokeReason: null },
    include: CERT_INCLUDE,
  });
  return json(certificateResponse(row));
});
