import { prisma } from "@phrase/db";
import { UpdateCertificateBody } from "@phrase/shared/api";
import { errors, json, readJson, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { CERT_INCLUDE, certificateResponse, ownCertificate } from "@/lib/services/certificates";

export const GET = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser(req);
  return json(certificateResponse(await ownCertificate(user.id, id)));
});

/** isPublic toggle; holderName can be corrected until the certificate is first shared. */
export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser(req);
  const c = await ownCertificate(user.id, id);
  const b = await readJson(req, UpdateCertificateBody);
  if (b.holderName !== undefined && b.holderName !== c.holderName && c._count.shares > 0) {
    throw errors.conflict("The name can't be changed after the certificate was shared");
  }
  const u = await prisma.certificate.update({
    where: { id: c.id },
    data: { ...(b.isPublic !== undefined ? { isPublic: b.isPublic } : {}), ...(b.holderName !== undefined ? { holderName: b.holderName } : {}) },
    include: CERT_INCLUDE,
  });
  return json(certificateResponse(u));
});
