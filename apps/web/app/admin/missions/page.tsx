"use client";
/* A7 list — missions with run stats; open one in the builder. */
import { useRouter } from "next/navigation";
import { useState } from "react";
import { APage, BnText, Btn, LangTag, NewContentPanel, StatusTag, cap1 } from "@/components/admin";
import { Empty, ErrorState, Loading, useToast } from "@/components/kit";
import { useAdminCreateMission, useAdminMissions } from "@/lib/api/hooks";

export default function Missions() {
  const router = useRouter();
  const q = useAdminMissions();
  const create = useAdminCreateMission();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  return (
    <APage crumb="Engage / Missions" title="Missions" actions={<Btn icon="plus" onClick={() => setAdding(true)}>New mission</Btn>}>
      {adding && (
        <NewContentPanel kind="mission" pending={create.isPending} onCancel={() => setAdding(false)}
          onCreate={(b) => create.mutate({ ...b, status: "DRAFT", graceDays: b.durationDays >= 15 ? 2 : 1, xpReward: b.durationDays >= 15 ? 500 : 200 }, {
            onSuccess: (x) => { setAdding(false); toast({ title: "Draft created", icon: "check" }); router.push(`/admin/missions/${x.id}`); },
            onError: (e) => toast({ title: "Could not create", body: e.message, icon: "x" }),
          })} />
      )}
      <div className="panel" style={{ padding: 0, overflow: "hidden" }}>
        {q.isError ? <ErrorState error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : q.data.items.length === 0 ? <Empty icon="flag" title="No missions yet" /> : (
          <div className="twrap">
            <table className="tbl">
              <thead><tr><th>Mission</th><th>Track</th><th>Length</th><th>Level</th><th>Active</th><th>Completed</th><th>Failed</th><th>Status</th></tr></thead>
              <tbody>
                {q.data.items.map((m) => (
                  <tr key={m.id} className="click" onClick={() => router.push(`/admin/missions/${m.id}`)}>
                    <td><BnText s={m.titleBn} b /><div className="cap">{m.titleEn}</div></td>
                    <td><LangTag l={m.track} /></td><td>{m.durationDays} days · {m.dayCount} set up</td><td>{cap1(m.difficulty)}</td>
                    <td>{m.runs.active.toLocaleString("en-US")}</td><td>{m.runs.completed.toLocaleString("en-US")}</td><td>{m.runs.failed.toLocaleString("en-US")}</td><td><StatusTag s={m.status} /></td>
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
