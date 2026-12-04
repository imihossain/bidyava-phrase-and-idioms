import { prisma } from "@phrase/db";
import { adapters } from "@/lib/env";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  let db = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    db = true;
  } catch {
    db = false;
  }
  return json({ ok: db, db, time: new Date().toISOString(), adapters: adapters() }, db ? 200 : 503);
}
