/** Serves files written by the local storage fallback (lib/storage.ts). */
import { getFile } from "@/lib/storage";
import { errors, route } from "@/lib/http";

const TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", pdf: "application/pdf", mp3: "audio/mpeg", m4a: "audio/mp4", svg: "image/svg+xml" };

export const GET = route<{ path: string[] }>(async (_req, { path }) => {
  if (path.some((p) => p === ".." || p.includes("\\"))) throw errors.badRequest("Bad path");
  const key = path.join("/");
  const data = await getFile(key);
  if (!data) throw errors.notFound("File");
  const ext = key.split(".").pop()?.toLowerCase() ?? "";
  return new Response(new Uint8Array(data), {
    headers: { "Content-Type": TYPES[ext] ?? "application/octet-stream", "Cache-Control": "public, max-age=86400" },
  });
});
