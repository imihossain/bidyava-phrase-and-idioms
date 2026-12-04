/** Push: Expo push service when EXPO_ACCESS_TOKEN is set, otherwise logged only. */
import { prisma } from "@phrase/db";
import { env } from "./env";

export async function pushToUser(userId: string, title: string, body: string, data: Record<string, unknown> = {}) {
  const tokens = await prisma.pushToken.findMany({ where: { userId }, select: { token: true } });
  if (!tokens.length) return { sent: 0 };
  if (!env.expoAccessToken) {
    console.log(`[push:log] user=${userId} tokens=${tokens.length} "${title}" — ${body}`);
    return { sent: 0 };
  }
  const r = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.expoAccessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify(tokens.map((t) => ({ to: t.token, title, body, data }))),
  });
  if (!r.ok) console.error("[push] expo failed", r.status);
  return { sent: tokens.length };
}
