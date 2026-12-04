/** Email: Resend (RESEND_API_KEY) or printed to the API console. */
import { env } from "./env";

export async function sendEmail(to: string, subject: string, text: string, html?: string) {
  if (!env.resendKey) {
    console.log(`\n[email:console] to=${to}\n  subject: ${subject}\n  ${text.replace(/\n/g, "\n  ")}\n`);
    return { id: "console" };
  }
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.emailFrom, to, subject, text, html }),
  });
  if (!r.ok) console.error("[email] resend failed", r.status, await r.text());
  return (await r.json().catch(() => ({}))) as { id?: string };
}
