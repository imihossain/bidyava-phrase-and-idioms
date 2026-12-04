import { clientIp, errors, json, route } from "@/lib/http";
import { hit } from "@/lib/ratelimit";
import { getUser } from "@/lib/session";
import { verifyCertificate } from "@/lib/services/certificates";

/**
 * Public verify: 200 valid / private / revoked, 404 not_found (with the error envelope).
 * 60 requests/min per IP. Views counted once per IP per day; the owner and bots are not counted.
 * SSR callers should forward the visitor's x-forwarded-for, user-agent and cookie.
 */
export const GET = route<{ code: string }>(async (req, { code }) => {
  const rl = await hit(`verify:${clientIp(req)}`, 60, 60);
  if (!rl.ok) throw errors.rateLimited(rl.retryAfterSec);
  const viewer = await getUser(req);
  const [status, body] = await verifyCertificate(req, decodeURIComponent(code), viewer?.id ?? null);
  return json(body, { status, headers: { "Cache-Control": "no-store" } });
});
