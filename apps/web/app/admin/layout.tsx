"use client";
/* Admin A1–A7 — ADMIN / EDITOR only (RequireAuth redirects others to /home). */
import { AdminShell } from "@/components/admin";
import { RequireAuth } from "@/components/shell";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <RequireAuth roles={["ADMIN", "EDITOR"]}><AdminShell>{children}</AdminShell></RequireAuth>;
}
