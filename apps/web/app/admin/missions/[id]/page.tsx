"use client";
/* A7 Mission builder — settings, day list, per-day tasks. Saving replaces all days (running missions keep their copies). */
import { use, useEffect, useState } from "react";
import type { AdminMission, AdminMissionBody, TaskType } from "@phrase/shared/api";
import { APage, BnText, Btn, Choice, Field, Kpi, STATUSES, StatusTag, TRACKS } from "@/components/admin";
import { Icon, type IconName } from "@/components/icon";
import { ErrorState, Loading, useToast } from "@/components/kit";
import { useAdminMission, useAdminUpdateMission } from "@/lib/api/hooks";

type Day = NonNullable<AdminMissionBody["days"]>[number];
const TASK: Record<TaskType, [IconName, string]> = { LEARN_ITEMS: ["book", "Learn items"], REVIEW: ["rotate", "Review due items"], PRACTICE: ["target", "Practice"], QUIZ: ["zap", "Quiz"], EXAM: ["clipboard", "Exam"] };

const toBody = (m: AdminMission): AdminMissionBody => ({
  slug: m.slug, titleEn: m.titleEn, titleBn: m.titleBn, descriptionEn: m.descriptionEn, descriptionBn: m.descriptionBn, durationDays: m.durationDays, track: m.track,
  difficulty: m.difficulty, graceDays: m.graceDays, xpReward: m.xpReward, coverImage: m.coverImage, badgeId: m.badgeId, status: m.status,
  days: [...m.days].sort((a, b) => a.dayNumber - b.dayNumber).map((d) => ({
    dayNumber: d.dayNumber, titleEn: d.titleEn, titleBn: d.titleBn, xpReward: d.xpReward,
    tasks: [...d.tasks].sort((a, b) => a.sortOrder - b.sortOrder).map((t) => ({ type: t.type, titleEn: t.titleEn, titleBn: t.titleBn, targetCount: t.targetCount, examId: t.examId, itemIds: t.itemIds })),
  })),
});

export default function MissionBuilder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const toast = useToast();
  const q = useAdminMission(id);
  const upd = useAdminUpdateMission();
  const [b, setB] = useState<AdminMissionBody | null>(null);
  const [sel, setSel] = useState(0);
  useEffect(() => { if (q.data) setB(toBody(q.data)); }, [q.data]);

  if (q.isError) return <APage crumb="Engage / Missions / Edit" title="Mission"><ErrorState error={q.error} retry={() => q.refetch()} /></APage>;
  if (!q.data || !b) return <APage crumb="Engage / Missions / Edit" title="Mission"><Loading /></APage>;
  const days = b.days ?? [];
  const day = days[sel];
  const set = <K extends keyof AdminMissionBody>(k: K, v: AdminMissionBody[K]) => setB({ ...b, [k]: v });
  const setDay = (p: Partial<Day>) => set("days", days.map((d, i) => (i === sel ? { ...d, ...p } : d)));
  const setTask = (ti: number, p: Partial<Day["tasks"][number]>) => setDay({ tasks: day.tasks.map((t, i) => (i === ti ? { ...t, ...p } : t)) });
  const addDay = () => { set("days", [...days, { dayNumber: days.length + 1, titleEn: `Day ${days.length + 1}`, titleBn: `দিন ${days.length + 1}`, xpReward: 30, tasks: [] }]); setSel(days.length); };
  const save = () => upd.mutate({ id, body: { ...b, durationDays: Math.max(b.durationDays, days.length) } }, {
    onSuccess: () => toast({ title: "Mission saved", icon: "check" }),
    onError: (e) => toast({ title: "Could not save", body: e.message, icon: "x" }),
  });
  const int = (v: string, min = 0) => Math.max(min, parseInt(v, 10) || 0);

  return (
    <APage crumb="Engage / Missions / Edit" title={<><BnText s={b.titleBn} /><StatusTag s={q.data.status} /></>}
      actions={<><a className="btn ghost" href={`/missions/${q.data.slug}`} target="_blank" rel="noreferrer"><Icon name="eye" size={16} />Preview</a><Btn icon="check" disabled={upd.isPending} onClick={save}>Save changes</Btn></>}>
      <div className="panel row g16 wrap" style={{ padding: "14px 18px", alignItems: "flex-end", flexDirection: "row" }}>
        <Field label="Title — বাংলা" style={{ width: 260 }}><input className="input bn" value={b.titleBn} onChange={(e) => set("titleBn", e.target.value)} /></Field>
        <Field label="Title — English" style={{ width: 240 }}><input className="input" value={b.titleEn} onChange={(e) => set("titleEn", e.target.value)} /></Field>
        <Field label="Length (days)" style={{ width: 110 }}><input className="input" type="number" min={1} max={60} value={b.durationDays} onChange={(e) => set("durationDays", int(e.target.value, 1))} /></Field>
        <Field label="Track" style={{ width: 210 }}><Choice label="Track" value={b.track} onChange={(v) => set("track", v)} options={TRACKS} /></Field>
        <Field label="Grace days" style={{ width: 100 }}><input className="input" type="number" min={0} max={10} value={b.graceDays ?? 0} onChange={(e) => set("graceDays", Math.min(10, int(e.target.value)))} /></Field>
        <Field label="Bonus XP" style={{ width: 100 }}><input className="input" type="number" min={0} value={b.xpReward ?? 0} onChange={(e) => set("xpReward", int(e.target.value))} /></Field>
        <Field label="Status" style={{ width: 140 }}>
          <select className="input" value={b.status} onChange={(e) => set("status", e.target.value as AdminMissionBody["status"])}>{STATUSES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </Field>
      </div>
      <div className="agrid k4">
        <Kpi label="Active runs" value={q.data.runs.active.toLocaleString("en-US")} icon="users" />
        <Kpi label="Completed" value={q.data.runs.completed.toLocaleString("en-US")} icon="trophy" />
        <Kpi label="Failed" value={q.data.runs.failed.toLocaleString("en-US")} icon="x" />
        <Kpi label="Completion" value={`${q.data.runs.total ? Math.round((q.data.runs.completed / q.data.runs.total) * 100) : 0}%`} icon="flag" />
      </div>
      <div className="acols">
        <div className="panel" style={{ width: 300, flexShrink: 0, gap: 4, padding: 14 }}>
          <div className="row between" style={{ padding: "4px 8px 8px" }}><div className="h3">Days</div><span className="cap">{days.length} / {b.durationDays}</span></div>
          {days.map((d, i) => (
            <button key={i} type="button" className={`dayrow${i === sel ? " on" : ""}`} onClick={() => setSel(i)} aria-current={i === sel}>
              <span className={`daydot${d.tasks.length ? " done" : ""}`} style={{ width: 30, height: 30, fontSize: 12 }}>{d.dayNumber}</span>
              <div className="grow" style={{ minWidth: 0 }}><div className="clamp1" style={{ fontWeight: 700, fontSize: 13.5 }}><BnText s={d.titleBn || d.titleEn} /></div><div className="cap" style={{ fontSize: 11.5 }}>{d.tasks.length} tasks · {d.xpReward ?? 0} XP</div></div>
              {!d.tasks.length && <span className="tag warn">empty</span>}
            </button>
          ))}
          <button type="button" className="cap brand-t row g4" style={{ fontWeight: 700, padding: "8px 12px" }} onClick={addDay}><Icon name="plus" size={14} />Add day</button>
        </div>
        {day ? (
          <div className="panel grow">
            <div className="row between wrap g8">
              <div><div className="over">Day {day.dayNumber}</div><div className="h2"><BnText s={day.titleBn} /></div></div>
              <div className="row g8">
                {sel > 0 && <Btn kind="ghost sm" onClick={() => setDay({ tasks: days[sel - 1].tasks.map((t) => ({ ...t })) })}>Copy from day {sel}</Btn>}
                <Btn kind="sec sm" icon="plus" disabled={day.tasks.length >= 10} onClick={() => setDay({ tasks: [...day.tasks, { type: "PRACTICE", titleEn: "Practice", titleBn: "প্র্যাকটিস", targetCount: 10 }] })}>Add task</Btn>
              </div>
            </div>
            <div className="row g12 wrap">
              <Field label="Day title — বাংলা" style={{ flex: "1 1 200px" }}><input className="input bn" value={day.titleBn} onChange={(e) => setDay({ titleBn: e.target.value })} /></Field>
              <Field label="Day title — English" style={{ flex: "1 1 200px" }}><input className="input" value={day.titleEn} onChange={(e) => setDay({ titleEn: e.target.value })} /></Field>
              <Field label="XP" style={{ width: 90 }}><input className="input" type="number" min={0} value={day.xpReward ?? 0} onChange={(e) => setDay({ xpReward: int(e.target.value) })} /></Field>
            </div>
            {day.tasks.map((t, ti) => (
              <div key={ti} className="card flat row g12 wrap" style={{ padding: "12px 14px" }}>
                <div className="icotile" style={{ width: 38, height: 38, background: "var(--brand-50)" }}><Icon name={TASK[t.type][0]} size={18} color="var(--brand)" /></div>
                <select className="ainput" style={{ width: 150 }} aria-label="Task type" value={t.type} onChange={(e) => setTask(ti, { type: e.target.value as TaskType })}>
                  {Object.entries(TASK).map(([k, [, l]]) => <option key={k} value={k}>{l}</option>)}
                </select>
                <input className="ainput grow" style={{ minWidth: 160 }} aria-label="Task title (English)" value={t.titleEn} onChange={(e) => setTask(ti, { titleEn: e.target.value })} />
                <input className="ainput grow bn" style={{ minWidth: 160 }} aria-label="Task title (Bangla)" value={t.titleBn} onChange={(e) => setTask(ti, { titleBn: e.target.value })} />
                <label className="row g6 cap">Target<input className="ainput" type="number" min={1} style={{ width: 70 }} value={t.targetCount ?? 1} onChange={(e) => setTask(ti, { targetCount: int(e.target.value, 1) })} /></label>
                {t.type === "LEARN_ITEMS" && <span className="cap">{t.itemIds?.length ? `${t.itemIds.length} items picked` : "auto-picked from track"}</span>}
                <button type="button" className="iconbtn" aria-label={`Remove task ${ti + 1}`} onClick={() => setDay({ tasks: day.tasks.filter((_, i) => i !== ti) })}><Icon name="trash" size={16} color="var(--ink-3)" /></button>
              </div>
            ))}
            {!day.tasks.length && <div className="cap center" style={{ padding: 20 }}>No tasks yet — learners would see an empty day.</div>}
          </div>
        ) : <div className="panel grow"><div className="cap">Add the first day.</div></div>}
      </div>
    </APage>
  );
}
