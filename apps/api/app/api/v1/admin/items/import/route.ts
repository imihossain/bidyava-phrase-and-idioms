import { AdminImportBody } from "@phrase/shared/api";
import { errors, json, readJson, route } from "@/lib/http";
import { requireStaff } from "@/lib/session";
import { importItemsCsv } from "@/lib/services/admin";

/** JSON `{ csv, publish?, dryRun? }` or multipart form-data with `file` (+ optional publish / dryRun fields). */
export const POST = route(async (req) => {
  await requireStaff(req);
  const ct = req.headers.get("content-type") ?? "";
  if (ct.includes("multipart/form-data")) {
    const fd = await req.formData();
    const file = fd.get("file");
    if (!file || typeof file === "string") throw errors.badRequest("Missing `file` field");
    const flag = (k: string) => ["1", "true", "on", "yes"].includes(String(fd.get(k) ?? "").toLowerCase());
    return json(await importItemsCsv(await file.text(), { publish: flag("publish"), dryRun: flag("dryRun") }));
  }
  const b = await readJson(req, AdminImportBody);
  return json(await importItemsCsv(b.csv, { publish: b.publish, dryRun: b.dryRun }));
});
