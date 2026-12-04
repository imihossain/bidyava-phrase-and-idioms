"use client";
/* A5 Question generator + bank — auto-generate from items (drafts), editor approves / rejects. */
import { useState } from "react";
import type { AdminQuestion, ContentStatus, Lang, QuestionType } from "@phrase/shared/api";
import { APage, BnText, Btn, Choice, Field, LangTag, isBn } from "@/components/admin";
import { Icon } from "@/components/icon";
import { Empty, ErrorState, Loading, useToast } from "@/components/kit";
import { useAdminCategories, useAdminGenerate, useAdminQuestions, useAdminUpdateQuestion } from "@/lib/api/hooks";

const TYPES: QuestionType[] = ["MCQ_MEANING", "MCQ_REVERSE", "FILL_BLANK", "TRUE_FALSE", "MATCH"];
type LangF = "ALL" | Lang;

function QCard({ q, onSet, busy }: { q: AdminQuestion; onSet: (s: ContentStatus) => void; busy: boolean }) {
  const opts = [...q.options].sort((a, b) => a.sortOrder - b.sortOrder);
  return (
    <div className="panel" style={{ gap: 10, opacity: q.status === "ARCHIVED" ? 0.6 : 1 }}>
      <div className="row between"><div className="row g6"><LangTag l={q.lang} /><span className="tag gray">{q.type}</span></div>{q.item && <span className="cap clamp1" style={{ maxWidth: "50%" }}><BnText s={q.item.text} /></span>}</div>
      <div className={`h3${isBn(q.prompt) ? " bn" : ""}`} style={{ fontSize: 15 }}>{q.prompt}</div>
      <div className="col g6">
        {opts.map((o) => (
          <div key={o.id} className={`row g8${isBn(o.text) ? " bn" : ""}`} style={{ padding: "7px 10px", borderRadius: 9, fontSize: 13, ...(o.isCorrect ? { background: "var(--ok-50)", fontWeight: 700, color: "#1d5a35" } : { background: "var(--surface-2)" }) }}>
            <span style={{ width: 16, flexShrink: 0 }}>{o.isCorrect ? <Icon name="check" size={13} color="var(--ok)" sw={3} /> : null}</span>{o.text}
          </div>
        ))}
        {opts.length === 0 && q.correctAnswer && <div className="cap">Answer: <b>{q.correctAnswer}</b></div>}
      </div>
      <div className="row between wrap g8">
        <span className="cap">{new Date(q.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · {q.difficulty.toLowerCase()}</span>
        {q.status === "DRAFT" ? (
          <div className="row g8"><Btn kind="ghost sm" icon="x" disabled={busy} onClick={() => onSet("ARCHIVED")}>Reject</Btn><Btn kind="sm" icon="check" disabled={busy} onClick={() => onSet("PUBLISHED")}>Approve</Btn></div>
        ) : q.status === "PUBLISHED" ? <span className="tag ok">Approved</span> : (
          <div className="row g8"><span className="tag bad">Rejected</span><Btn kind="ghost sm" onClick={() => onSet("DRAFT")}>Undo</Btn></div>
        )}
      </div>
    </div>
  );
}

export default function Questions() {
  const toast = useToast();
  const cats = useAdminCategories();
  const gen = useAdminGenerate();
  const upd = useAdminUpdateQuestion();
  const [cat, setCat] = useState("");
  const [lang, setLang] = useState<LangF>("ALL");
  const [types, setTypes] = useState<QuestionType[]>(["MCQ_MEANING", "MCQ_REVERSE", "FILL_BLANK"]);
  const [status, setStatus] = useState<ContentStatus>("DRAFT");
  const [last, setLast] = useState<string | null>(null);
  const list = useAdminQuestions({ status, lang: lang === "ALL" ? undefined : lang, limit: 30 });
  const rows = list.data?.items ?? [];
  const pending = rows.filter((r) => r.status === "DRAFT");

  const generate = () => gen.mutate({ categoryId: cat || undefined, lang: lang === "ALL" ? undefined : lang, types, status: "DRAFT", skipExisting: true }, {
    onSuccess: (r) => { setLast(`${r.created} generated · ${r.skipped} skipped`); setStatus("DRAFT"); toast({ title: `${r.created} questions generated`, icon: "sparkles" }); },
    onError: (e) => toast({ title: "Generation failed", body: e.message, icon: "x" }),
  });
  const setOne = (id: string, s: ContentStatus) => upd.mutate({ id, body: { status: s } });
  const approveAll = async () => { await Promise.all(pending.map((r) => upd.mutateAsync({ id: r.id, body: { status: "PUBLISHED" } }))); toast({ title: `${pending.length} approved`, icon: "check" }); };

  return (
    <APage crumb="Content / Question bank" title="Question generator"
      actions={<><Btn kind="sec" icon="check" disabled={!pending.length || upd.isPending} onClick={approveAll}>Approve all ({pending.length})</Btn><Btn icon="sparkles" disabled={gen.isPending || !types.length} onClick={generate}>{gen.isPending ? "Generating…" : "Generate"}</Btn></>}>
      <div className="panel row g16 wrap" style={{ padding: "14px 18px", alignItems: "flex-end", flexDirection: "row" }}>
        <Field label="Source" style={{ width: 230 }}>
          <select className="input" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">All published items</option>{cats.data?.items.map((c) => <option key={c.id} value={c.id}>Category · {c.nameEn}</option>)}
          </select>
        </Field>
        <Field label="Language" style={{ width: 200 }}><Choice<LangF> label="Language" value={lang} onChange={setLang} options={[["EN", "EN"], ["BN", "বাংলা"], ["ALL", "Both"]]} /></Field>
        <Field label="Question types">
          <div className="row g6 wrap">
            {TYPES.map((t) => { const on = types.includes(t); return <button key={t} type="button" aria-pressed={on} className={`chip${on ? " on" : ""}`} onClick={() => setTypes((x) => (on ? x.filter((y) => y !== t) : [...x, t]))}>{t}</button>; })}
          </div>
        </Field>
        <div className="grow" />
        {last && <span className="cap">{last}</span>}
      </div>
      <div className="row g8 wrap">
        {([["DRAFT", "Pending review"], ["PUBLISHED", "Approved"], ["ARCHIVED", "Rejected"]] as [ContentStatus, string][]).map(([k, l]) => (
          <button key={k} type="button" className={`chip${status === k ? " on" : ""}`} onClick={() => setStatus(k)}>{l}</button>
        ))}
      </div>
      {list.isError ? <ErrorState error={list.error} retry={() => list.refetch()} /> : !list.data ? <Loading /> : rows.length === 0 ? (
        <Empty icon="sparkles" title={status === "DRAFT" ? "Nothing waiting for review" : "No questions here yet"} body={status === "DRAFT" ? "Generate questions from items, then approve the good ones." : undefined} />
      ) : (
        <div className="agrid q3">{rows.map((q) => <QCard key={q.id} q={q} busy={upd.isPending} onSet={(s) => setOne(q.id, s)} />)}</div>
      )}
    </APage>
  );
}
