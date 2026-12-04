/**
 * File storage. Local fallback: apps/api/.storage, served by GET /api/files/<key> (dev route).
 * R2 (R2_* env) is not wired yet — files still go to local storage and a warning is logged.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "./env";

const ROOT = path.join(process.cwd(), ".storage");

function safeKey(key: string) {
  const clean = path.posix.normalize(key).replace(/^(\.\.(\/|$))+/, "").replace(/^\/+/, "");
  if (clean.includes("..")) throw new Error("bad storage key");
  return clean;
}

export async function putFile(key: string, data: Buffer | string, _contentType?: string): Promise<string> {
  if (env.r2Bucket) console.warn("[storage] R2 adapter not implemented yet; writing locally");
  const k = safeKey(key);
  const file = path.join(ROOT, k);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, data);
  return `${env.authUrl}/api/files/${k}`;
}

export async function getFile(key: string): Promise<Buffer | null> {
  try {
    return await readFile(path.join(ROOT, safeKey(key)));
  } catch {
    return null;
  }
}
