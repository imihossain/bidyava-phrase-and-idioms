import { ShareLinksQuery } from "@phrase/shared/api";
import { json, readQuery, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { ownCertificate, shareLinksFor } from "@/lib/services/certificates";

export const GET = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser(req);
  const q = readQuery(req, ShareLinksQuery);
  return json(shareLinksFor(await ownCertificate(user.id, id), q.tone ?? "professional"));
});
