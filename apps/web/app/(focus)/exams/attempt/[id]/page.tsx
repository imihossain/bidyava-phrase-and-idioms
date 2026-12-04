"use client";
/* 23 Exam question + 24 submit sheet. Server-timed (expiresAt / serverNow), debounced autosave, flags, palette. */
import { useRouter } from "next/navigation";
import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ExamAnswerInput, ExamAttemptQuestion } from "@phrase/shared/api";
import { Progress } from "@/components/art";
import { Icon, Sym } from "@/components/icon";
import { BackBtn, ErrorState, Loading, Sheet, useToast } from "@/components/kit";
import { QuestionBody, QuestionHead, isAnswered, type Answer } from "@/components/question";
import { mmss, useI18n } from "@/lib/i18n";
import { useAttempt, useSaveExamAnswers, useSubmitExam } from "@/lib/api/hooks";

const BN_KEYS = "কখগঘঙচ";
const toAnswer = (a: ExamAttemptQuestion["answer"]): Answer | undefined =>
  a ? { selectedOptionId: a.selectedOptionId ?? undefined, answerText: a.answerText ?? undefined, matches: a.matches } : undefined;
const toInput = (questionId: string, a: Answer | undefined): ExamAnswerInput =>
  ({ questionId, selectedOptionId: a?.selectedOptionId ?? null, answerText: a?.answerText ?? null, ...(a?.matches ? { matches: a.matches } : {}) });

function useFlags(id: string) {
  const key = `phrase.flags.${id}`;
  const [flags, set] = useState<Set<string>>(() => new Set());
  useEffect(() => { try { set(new Set(JSON.parse(localStorage.getItem(key) ?? "[]"))); } catch { /* none */ } }, [key]);
  const toggle = (qid: string) => set((f) => {
    const x = new Set(f);
    if (x.has(qid)) x.delete(qid); else x.add(qid);
    try { localStorage.setItem(key, JSON.stringify([...x])); } catch { /* private mode */ }
    return x;
  });
  return [flags, toggle] as const;
}

export default function Attempt({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, n, say } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const q = useAttempt(id);
  const save = useSaveExamAnswers(id);
  const submit = useSubmitExam(id);
  const [answers, setAnswers] = useState<Record<string, Answer | undefined> | null>(null);
  const [idx, setIdx] = useState(0);
  const [flags, toggleFlag] = useFlags(id);
  const [sheet, setSheet] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [now, setNow] = useState(() => Date.now());
  const dirty = useRef(new Set<string>());
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const warned = useRef(new Set<number>());
  const ending = useRef(false);

  const a = q.data;
  const qs = useMemo(() => a?.questions ?? [], [a]);

  // init from the server copy (resume) and jump to the first unanswered question
  useEffect(() => {
    if (!a || answers) return;
    if (a.status !== "IN_PROGRESS") { router.replace(`/exams/attempt/${id}/result`); return; }
    const init: Record<string, Answer | undefined> = {};
    for (const x of a.questions) init[x.id] = toAnswer(x.answer);
    setAnswers(init);
    const first = a.questions.findIndex((x) => !isAnswered(x, init[x.id]));
    setIdx(first < 0 ? 0 : first);
  }, [a, answers, id, router]);

  const flush = useCallback(async () => {
    const ids = [...dirty.current];
    if (!ids.length || !answersRef.current) return;
    dirty.current.clear();
    setSaveState("saving");
    try {
      await save.mutateAsync({ answers: ids.map((qid) => toInput(qid, answersRef.current![qid])) });
      setSaveState("saved");
    } catch (e) {
      ids.forEach((x) => dirty.current.add(x));
      setSaveState("error");
      throw e;
    }
  }, [save]);

  // debounce autosave
  useEffect(() => {
    if (!dirty.current.size) return;
    const h = setTimeout(() => { flush().catch(() => {}); }, 700);
    return () => clearTimeout(h);
  }, [answers, flush]);

  // server-synced clock: offset = serverNow − client time when the response arrived
  const offset = a ? Date.parse(a.serverNow) - q.dataUpdatedAt : 0;
  const remaining = a ? Math.max(0, Math.round((Date.parse(a.expiresAt) - (now + offset)) / 1000)) : 0;
  useEffect(() => { const h = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(h); }, []);

  const finish = useCallback(async (expired: boolean) => {
    if (ending.current) return;
    ending.current = true;
    try { await flush(); } catch { /* the server keeps what was saved */ }
    submit.mutate(undefined, {
      onSuccess: () => {
        if (expired) { const m = say("exam.expired"); toast({ title: m.title, body: m.body, icon: "clock" }); }
        router.replace(`/exams/attempt/${id}/result`);
      },
      onError: () => { ending.current = false; },
    });
  }, [flush, submit, say, toast, router, id]);

  useEffect(() => {
    if (!a || !answers) return;
    for (const mark of [300, 60]) {
      if (remaining <= mark && remaining > 0 && !warned.current.has(mark) && a.exam.durationMin * 60 > mark) {
        warned.current.add(mark);
        toast({ title: say("exam.time_low", { min: Math.ceil(mark / 60) }).title, icon: "clock" });
      }
    }
    if (remaining <= 0) finish(true);
  }, [remaining, a, answers, finish, toast, say]);

  const cur = qs[idx];
  const setAnswer = useCallback((v: Answer) => {
    if (!cur) return;
    dirty.current.add(cur.id);
    setSaveState("idle");
    setAnswers((s) => ({ ...(s ?? {}), [cur.id]: v }));
  }, [cur]);

  const go = useCallback((i: number) => {
    flush().catch(() => {});
    setIdx(Math.max(0, Math.min(qs.length - 1, i)));
    window.scrollTo({ top: 0 });
  }, [flush, qs.length]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!cur || sheet || (e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowRight") { if (idx < qs.length - 1) go(idx + 1); return; }
      if (e.key === "ArrowLeft") { go(idx - 1); return; }
      if (e.key.toLowerCase() === "f" && !e.metaKey && !e.ctrlKey) { toggleFlag(cur.id); return; }
      if (cur.type === "MATCH" || cur.type === "FILL_BLANK") return;
      const i = "abcd".indexOf(e.key.toLowerCase()) >= 0 ? "abcd".indexOf(e.key.toLowerCase()) : "1234".indexOf(e.key);
      if (i >= 0 && cur.options[i]) setAnswer({ selectedOptionId: cur.options[i].id });
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [cur, idx, qs.length, sheet, go, toggleFlag, setAnswer]);

  const top = (num: number, total: number) => (
    <div className="topbar">
      <BackBtn icon="x" flat href={a ? `/exams/${a.exam.slug}` : "/exams"} />
      <div className="grow col" style={{ gap: 2 }}>
        <span className="h3" style={{ fontSize: 15 }}>{t("Q", "প্রশ্ন")} {n(num)} <span className="muted">/ {n(total)}</span></span>
        <Progress pct={(num / Math.max(1, total)) * 100} />
      </div>
      {a && <span className="pill timer" role="timer" aria-live={remaining <= 60 ? "polite" : "off"} style={{ fontVariantNumeric: "tabular-nums", ...(remaining <= 60 ? { background: "var(--bad)" } : {}) }}>
        <Icon name="clock" size={16} color="#fff" /> {n(mmss(remaining))}
      </span>}
    </div>
  );

  if (q.isError) return <div className="sessionwrap">{top(0, 1)}<div className="content"><ErrorState error={q.error} retry={() => q.refetch()} /></div></div>;
  if (!a || !answers || !cur) return <div className="sessionwrap">{top(0, 1)}<div className="content"><Loading /></div></div>;

  const answered = qs.filter((x) => isAnswered(x, answers[x.id])).length;
  const skipped = qs.length - answered;
  const flagged = qs.filter((x) => flags.has(x.id)).length;
  const last = idx === qs.length - 1;
  const confirm = say("exam.submit_confirm", { answered, total: qs.length });
  const on = flags.has(cur.id);

  return (
    <div className="sessionwrap">
      {top(idx + 1, qs.length)}
      <div className="content" style={{ gap: 16 }}>
        <QuestionBody key={cur.id} q={cur} value={answers[cur.id]} onChange={setAnswer} keys={cur.lang === "BN" ? BN_KEYS : undefined}
          head={
            <div className="row between g8">
              <QuestionHead q={cur} />
              <button type="button" className="row g6 cap" aria-pressed={on} onClick={() => toggleFlag(cur.id)}
                style={{ color: on ? "var(--accent-700)" : "var(--ink-3)", fontWeight: 700, flexShrink: 0 }}>
                <Icon name="flag" size={15} fill={on ? "currentColor" : "none"} fo={on ? 0.3 : undefined} /> {on ? t("Flagged", "চিহ্নিত") : t("Flag", "চিহ্ন দাও")}
              </button>
            </div>
          } />
        <div className="row g6 cap" aria-live="polite">
          {saveState === "error" ? <><Icon name="x" size={14} color="var(--bad)" sw={3} /> <span style={{ color: "var(--bad-ink)" }}>{say("error.save_failed").title}</span></>
            : saveState === "saving" ? <><Icon name="rotate" size={14} /> {t("Saving…", "সেভ হচ্ছে…")}</>
            : <><Icon name="check" size={14} color="var(--ok)" sw={3} /> {t("Saved", "সেভ হয়েছে")}</>}
          {" · "}{t(`${answered} answered`, `${n(answered)}টা উত্তর`)}{flagged > 0 && ` · ${t(`${flagged} flagged`, `${n(flagged)}টা চিহ্নিত`)}`}
        </div>
        <nav className="row wrap" style={{ gap: 7 }} aria-label={t("Questions", "প্রশ্নগুলো")}>
          {qs.map((x, i) => {
            const isCur = i === idx, f = flags.has(x.id), done = isAnswered(x, answers[x.id]);
            const st: React.CSSProperties = isCur ? { background: "#fff", color: "var(--brand)", boxShadow: "0 0 0 2px var(--brand)" }
              : f ? { background: "var(--accent-50)", color: "var(--accent-700)", boxShadow: "inset 0 0 0 1.5px var(--accent)" }
              : done ? { background: "var(--brand)", color: "#fff" } : { background: "var(--surface-2)", color: "var(--ink-3)" };
            return (
              <button key={x.id} type="button" aria-current={isCur ? "step" : undefined} aria-label={t(`Question ${i + 1}${done ? ", answered" : ""}${f ? ", flagged" : ""}`, `প্রশ্ন ${n(i + 1)}`)}
                onClick={() => go(i)} style={{ width: 30, height: 30, borderRadius: 9, display: "grid", placeItems: "center", fontSize: 12, fontWeight: 800, ...st }}>{n(i + 1)}</button>
            );
          })}
        </nav>
      </div>
      <div className="bottom dock" style={{ flexDirection: "row" }}>
        <button type="button" className="btn sec" disabled={idx === 0} onClick={() => go(idx - 1)}><Icon name="left" size={18} /> {t("Prev", "আগের")}</button>
        {last ? <button type="button" className="btn" onClick={() => setSheet(true)}>{t("Submit", "জমা দাও")} <Icon name="check" size={18} sw={2.6} /></button>
          : <button type="button" className="btn" onClick={() => go(idx + 1)}>{t("Next", "পরের")} <Icon name="right" size={18} /></button>}
      </div>

      <Sheet open={sheet} onClose={() => setSheet(false)} label={confirm.title}>
        <div className="col g8 center" style={{ alignItems: "center" }}>
          <Sym name="clipboard" color="orange" size={64} />
          <div className="h2">{confirm.title}</div>
          {confirm.body && <div className="body">{confirm.body}</div>}
        </div>
        <div className="row g8">
          <div className="card flat grow col g4 center" style={{ padding: 12, flex: 1 }}><div className="h2" style={{ color: "var(--ok)" }}>{n(answered)}</div><div className="cap">{t("Answered", "উত্তর দিয়েছ")}</div></div>
          <div className="card flat grow col g4 center" style={{ padding: 12, flex: 1 }}><div className="h2" style={{ color: "var(--bad)" }}>{n(skipped)}</div><div className="cap">{t("Skipped", "বাদ")}</div></div>
          <div className="card flat grow col g4 center" style={{ padding: 12, flex: 1 }}><div className="h2" style={{ color: "var(--accent-700)" }}>{n(flagged)}</div><div className="cap">{t("Flagged", "চিহ্নিত")}</div></div>
        </div>
        {submit.isError && <ErrorState error={submit.error} compact />}
        <button type="button" className="btn" disabled={submit.isPending} onClick={() => finish(false)}>{submit.isPending ? t("Submitting…", "জমা হচ্ছে…") : t("Submit now", "এখনই জমা দাও")}</button>
        {skipped > 0 && (
          <button type="button" className="btn ghost" onClick={() => { setSheet(false); go(qs.findIndex((x) => !isAnswered(x, answers[x.id]))); }}>
            {t(`Review skipped (${skipped})`, `বাদ পড়াগুলো দেখো (${n(skipped)})`)}
          </button>
        )}
      </Sheet>
    </div>
  );
}
