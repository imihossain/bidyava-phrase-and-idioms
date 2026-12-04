/** Auth guards: cookie session (web) or `Authorization: Bearer <token>` (mobile, Better Auth bearer plugin). */
import { prisma, type User } from "@phrase/db";
import { auth } from "./auth";
import { errors } from "./http";

export async function getUser(req: Request): Promise<User | null> {
  const s = await auth.api.getSession({ headers: req.headers }).catch(() => null);
  if (!s?.user?.id) return null;
  return prisma.user.findUnique({ where: { id: s.user.id } });
}

export async function requireUser(req: Request): Promise<User> {
  const u = await getUser(req);
  if (!u) throw errors.unauthorized();
  return u;
}

/** Content admin: ADMIN or EDITOR. */
export async function requireStaff(req: Request): Promise<User> {
  const u = await requireUser(req);
  if (u.role !== "ADMIN" && u.role !== "EDITOR") throw errors.forbidden("Admin access only");
  return u;
}

/** Users, roles, certificates: ADMIN only. */
export async function requireAdmin(req: Request): Promise<User> {
  const u = await requireUser(req);
  if (u.role !== "ADMIN") throw errors.forbidden("Admin access only");
  return u;
}
