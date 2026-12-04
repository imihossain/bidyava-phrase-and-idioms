"use client";
/* Users — search, role changes (ADMIN only can promote). */
import { useState } from "react";
import type { Role } from "@phrase/shared/api";
import { APage, LangTag } from "@/components/admin";
import { Icon } from "@/components/icon";
import { Avatar, Empty, ErrorState, Loading, useToast } from "@/components/kit";
import { useAdminUpdateUser, useAdminUsers, useSession } from "@/lib/api/hooks";

export default function Users() {
  const toast = useToast();
  const me = useSession();
  const [q, setQ] = useState("");
  const [role, setRole] = useState<Role | undefined>();
  const list = useAdminUsers({ q: q || undefined, role });
  const upd = useAdminUpdateUser();
  const canPromote = me.data?.role === "ADMIN";
  return (
    <APage crumb="People / Users" title="Users">
      <div className="row g10 wrap">
        <label className="ainput" style={{ width: 320, maxWidth: "100%" }}><Icon name="search" size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email…" aria-label="Search users" /></label>
        {([[undefined, "All"], ["USER", "Learners"], ["EDITOR", "Editors"], ["ADMIN", "Admins"]] as [Role | undefined, string][]).map(([k, l]) => (
          <button key={l} type="button" className={`chip${role === k ? " on" : ""}`} onClick={() => setRole(k)}>{l}</button>
        ))}
      </div>
      <div className="panel" style={{ padding: 0, overflow: "hidden" }}>
        {list.isError ? <ErrorState error={list.error} retry={() => list.refetch()} /> : !list.data ? <Loading /> : list.data.items.length === 0 ? <Empty icon="users" title="No users match" /> : (
          <div className="twrap">
            <table className="tbl">
              <thead><tr><th>User</th><th>Track</th><th>Level</th><th>Streak</th><th>Last active</th><th>Joined</th><th>Role</th></tr></thead>
              <tbody>
                {list.data.items.map((u) => (
                  <tr key={u.id}>
                    <td><div className="row g10"><Avatar name={u.name ?? u.email ?? "?"} size={30} /><div style={{ minWidth: 0 }}><b>{u.name ?? "—"}</b><div className="cap">{u.email}</div></div></div></td>
                    <td><LangTag l={u.track} /></td><td>{u.level} · {u.xp.toLocaleString("en-US")} XP</td><td>{u.currentStreak}</td>
                    <td>{u.lastActiveOn ?? "—"}</td><td>{new Date(u.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</td>
                    <td>
                      <select className="ainput" style={{ height: 32, width: 110 }} aria-label={`Role for ${u.name ?? u.email}`} value={u.role} disabled={!canPromote || u.id === me.data?.id || upd.isPending}
                        onChange={(e) => upd.mutate({ id: u.id, body: { role: e.target.value as Role } }, { onSuccess: () => toast({ title: "Role updated", icon: "check" }), onError: (er) => toast({ title: "Could not update", body: er.message, icon: "x" }) })}>
                        <option value="USER">Learner</option><option value="EDITOR">Editor</option><option value="ADMIN">Admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </APage>
  );
}
