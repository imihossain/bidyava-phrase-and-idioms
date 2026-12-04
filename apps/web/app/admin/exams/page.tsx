"use client";
/* A6 list — exams with attempts; open one to edit in the builder. */
import { useRouter } from "next/navigation";
import { useState } from "react";
import { APage, BnText, Btn, LangTag, NewContentPanel, StatusTag, cap1 } from "@/components/admin";
import { Empty, ErrorState, Loading, useToast } from "@/components/kit";
import { useAdminCreateExam, useAdminExams } from "@/lib/api/hooks";

export default function Exams() {
  const router = useRouter();
  const q = useAdminExams();
  const create = useAdminCreateExam();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  return (
    <APage crumb="Engage / Exams" title="Exams" actions={<Btn icon="plus" onClick={() => setAdding(true)}>New exam</Btn>}>
      {adding && (
        <NewContentPanel kind="exam" pending={create.isPending} onCancel={() => setAdding(false)}
          onCreate={({ durationDays: _d, ...b }) => create.mutate({ ...b, status: "DRAFT" }, {
            onSuccess: (x) => { setAdding(false); toast({ title: "Draft created", icon: "check" }); router.push(`/admin/exams/${x.id}`); },
            onError: (e) => toast({ title: "Could not create", body: e.message, icon: "x" }),
          })} />
      )}
      <div className="panel" style={{ padding: 0, overflow: "hidden" }}>
        {q.isError ? <ErrorState error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : q.data.items.length === 0 ? <Empty icon="clipboard" title="No exams yet" /> : (
          <div className="twrap">
            <table className="tbl">
              <thead><tr><th>Exam</th><th>Track</th><th>Level</th><th>Questions</th><th>Duration</th><th>Pass</th><th>Access</th><th>Attempts</th><th>Status</th></tr></thead>
              <tbody>
                {q.data.items.map((e) => (
                  <tr key={e.id} className="click" onClick={() => router.push(`/admin/exams/${e.id}`)}>
                    <td><BnText s={e.titleBn} b /><div className="cap">{e.titleEn}</div></td>
                    <td><LangTag l={e.track} /></td><td>{cap1(e.difficulty)}</td><td>{e.questionCount}</td><td>{e.durationMin} min</td><td>{e.passPercent}%</td>
                    <td>{e.isFree ? <span className="tag ok">Free</span> : <span className="tag warn">Pro</span>}</td><td>{e.attemptCount.toLocaleString("en-US")}</td><td><StatusTag s={e.status} /></td>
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
