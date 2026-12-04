"use client";
/* A6 Exam builder — settings + ordered question list (add from bank, reorder, remove). */
import { use, useEffect, useMemo, useState } from "react";
import type { AdminExam, AdminExamBody, AdminQuestion } from "@phrase/shared/api";
import { APage, BnText, Btn, Choice, Field, LEVELS, LangTag, StatusTag, TRACKS, cap1 } from "@/components/admin";
import { Icon } from "@/components/icon";
import { ErrorState, Loading, Toggle, useToast } from "@/components/kit";
import { useAdminExam, useAdminQuestions, useAdminUpdateExam } from "@/lib/api/hooks";

type Row = { questionId: string; marks: number; question?: AdminQuestion };
const toBody = (e: AdminExam): AdminExamBody => ({
  slug: e.slug, titleEn: e.titleEn, titleBn: e.titleBn, descriptionEn: e.descriptionEn, descriptionBn: e.descriptionBn, track: e.track, difficulty: e.difficulty,
  durationMin: e.durationMin, passPercent: e.passPercent, isFree: e.isFree, shuffleQuestions: e.shuffleQuestions, maxAttempts: e.maxAttempts, status: e.status,
});

export default function ExamBuilder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const toast = useToast();
  const q = useAdminExam(id);
  const upd = useAdminUpdateExam();
  const [b, setB] = useState<AdminExamBody | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [adding, setAdding] = useState(false);
  const [find, setFind] = useState("");
  const bank = useAdminQuestions({ q: find || undefined, status: "PUBLISHED", limit: 12 });

  useEffect(() => { if (q.data) { setB(toBody(q.data)); setRows([...q.data.questions].sort((x, y) => x.sortOrder - y.sortOrder)); } }, [q.data]);
  const mix = useMemo(() => LEVELS.map(([k, l]) => [l, rows.filter((r) => r.question?.difficulty === k).length] as const).filter(([, n]) => n), [rows]);

  if (q.isError) return <APage crumb="Engage / Exams / Edit" title="Exam"><ErrorState error={q.error} retry={() => q.refetch()} /></APage>;
  if (!q.data || !b) return <APage crumb="Engage / Exams / Edit" title="Exam"><Loading /></APage>;
  const set = <K extends keyof AdminExamBody>(k: K, v: AdminExamBody[K]) => setB({ ...b, [k]: v });
  const move = (i: number, d: -1 | 1) => setRows((r) => { const n = [...r]; const j = i + d; if (j < 0 || j >= n.length) return r; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const submit = (status?: AdminExamBody["status"]) => upd.mutate({ id, body: { ...b, ...(status ? { status } : {}), questions: rows.map((r) => ({ questionId: r.questionId, marks: r.marks })) } }, {
    onSuccess: () => toast({ title: status === "PUBLISHED" ? "Exam published" : "Saved", icon: "check" }),
    onError: (e) => toast({ title: "Could not save", body: e.message, icon: "x" }),
  });
  const num = (v: string) => Math.max(1, parseInt(v, 10) || 1);

  return (
    <APage crumb="Engage / Exams / Edit" title={<><BnText s={b.titleBn} /><StatusTag s={q.data.status} /></>}
      actions={<><Btn kind="sec" disabled={upd.isPending} onClick={() => submit()}>Save draft</Btn><Btn icon="check" disabled={upd.isPending || !rows.length} onClick={() => submit("PUBLISHED")}>Publish exam</Btn></>}>
      <div className="acols">
        <div className="panel" style={{ width: 400, flexShrink: 0 }}>
          <div className="h3">Settings</div>
          <Field label="Title — বাংলা"><input className="input bn" value={b.titleBn} onChange={(e) => set("titleBn", e.target.value)} /></Field>
          <Field label="Title — English"><input className="input" value={b.titleEn} onChange={(e) => set("titleEn", e.target.value)} /></Field>
          <Field label="Track"><Choice label="Track" value={b.track} onChange={(v) => set("track", v)} options={TRACKS} /></Field>
          <div className="row g12">
            <Field label="Duration (min)" style={{ flex: 1 }}><input className="input" type="number" min={1} value={b.durationMin ?? 15} onChange={(e) => set("durationMin", num(e.target.value))} /></Field>
            <Field label="Pass mark %" style={{ flex: 1 }}><input className="input" type="number" min={1} max={100} value={b.passPercent ?? 60} onChange={(e) => set("passPercent", Math.min(100, num(e.target.value)))} /></Field>
          </div>
          <div className="row g12">
            <Field label="Level" style={{ flex: 1 }}>
              <select className="input" value={b.difficulty} onChange={(e) => set("difficulty", e.target.value as AdminExamBody["difficulty"])}>{LEVELS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            </Field>
            <Field label="Attempts" style={{ flex: 1 }}>
              <select className="input" value={b.maxAttempts ?? 0} onChange={(e) => set("maxAttempts", +e.target.value || null)}>
                <option value={0}>Unlimited</option>{[1, 2, 3, 5].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </Field>
          </div>
          <div className="divider" />
          <div className="row between"><span className="body" style={{ color: "var(--ink)" }}>Shuffle questions</span><Toggle on={!!b.shuffleQuestions} onChange={(v) => set("shuffleQuestions", v)} label="Shuffle questions" /></div>
          <div className="row between"><span className="body" style={{ color: "var(--ink)" }}>Free for everyone</span><Toggle on={!!b.isFree} onChange={(v) => set("isFree", v)} label="Free for everyone" /></div>
          <div className="cap">{q.data.attemptCount.toLocaleString("en-US")} attempts so far</div>
        </div>
        <div className="panel grow">
          <div className="row between wrap g8">
            <div><div className="h3">Questions · {rows.length}</div><div className="cap">{mix.map(([l, n]) => `${l} ${n}`).join(" · ") || "No questions yet"}</div></div>
            <Btn kind="sec sm" icon={adding ? "x" : "plus"} onClick={() => setAdding((a) => !a)}>{adding ? "Done" : "Add from bank"}</Btn>
          </div>
          {adding && (
            <div className="card flat col g8" style={{ padding: 12 }}>
              <label className="ainput"><Icon name="search" size={15} /><input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search approved questions…" /></label>
              {bank.data?.items.filter((x) => !rows.some((r) => r.questionId === x.id)).map((x) => (
                <button key={x.id} type="button" className="row g8 li" style={{ textAlign: "left" }} onClick={() => setRows((r) => [...r, { questionId: x.id, marks: 1, question: x }])}>
                  <Icon name="plus" size={14} color="var(--brand)" /><span className="grow clamp1"><BnText s={x.prompt} /></span><LangTag l={x.lang} /><span className="cap">{x.type}</span>
                </button>
              ))}
            </div>
          )}
          <div className="twrap">
            <table className="tbl">
              <thead><tr><th style={{ width: 64 }} /><th style={{ width: 40 }}>#</th><th>Question</th><th>Lang</th><th>Type</th><th>Level</th><th>Marks</th><th style={{ width: 40 }} /></tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.questionId}>
                    <td className="nowrap"><button type="button" className="iconbtn" aria-label="Move up" disabled={!i} onClick={() => move(i, -1)}><Icon name="left" size={14} style={{ transform: "rotate(90deg)" }} /></button>
                      <button type="button" className="iconbtn" aria-label="Move down" disabled={i === rows.length - 1} onClick={() => move(i, 1)}><Icon name="down" size={14} /></button></td>
                    <td className="cap">{i + 1}</td>
                    <td className="ell" style={{ maxWidth: 360 }}><BnText s={r.question?.prompt ?? r.questionId} b /></td>
                    <td>{r.question && <LangTag l={r.question.lang} />}</td>
                    <td><span className="cap" style={{ fontSize: 11, fontWeight: 700 }}>{r.question?.type}</span></td>
                    <td>{r.question ? cap1(r.question.difficulty) : ""}</td>
                    <td><input className="ainput" type="number" min={1} max={10} aria-label={`Marks for question ${i + 1}`} style={{ width: 64, height: 32 }} value={r.marks}
                      onChange={(e) => setRows((x) => x.map((y, j) => (j === i ? { ...y, marks: Math.min(10, num(e.target.value)) } : y)))} /></td>
                    <td><button type="button" className="iconbtn" aria-label={`Remove question ${i + 1}`} onClick={() => setRows((x) => x.filter((_, j) => j !== i))}><Icon name="trash" size={15} color="var(--ink-3)" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </APage>
  );
}
