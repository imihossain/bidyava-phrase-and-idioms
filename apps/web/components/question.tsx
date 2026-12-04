"use client";
/* Question bodies shared by practice (15–19) and exams (23, 26): MCQ / reverse / true-false, fill blank, match. */
import { useEffect, useState } from "react";
import type { QuestionPublic } from "@phrase/shared/api";
import { Icon } from "./icon";
import { TrackTag } from "./kit";
import { SpeakBtn, bnCls } from "./learn";
import { useI18n } from "@/lib/i18n";

export type Answer = { selectedOptionId?: string; answerText?: string; matches?: { leftId: string; rightId: string }[] };
export type Reveal = { correctOptionId: string | null; correctMatches: { leftId: string; rightId: string }[] | null } | null;

export const isAnswered = (q: QuestionPublic, a: Answer | undefined) =>
  !!a && (q.type === "MATCH" ? (a.matches?.length ?? 0) === (q.match?.left.length ?? 0) : !!(a.selectedOptionId || a.answerText));

const KEYS = "ABCDEF";

export function QuestionHead({ q, extra }: { q: QuestionPublic; extra?: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="row g8 wrap">
      <TrackTag k={q.type === "MATCH" || q.instructionEn.toLowerCase().includes("equivalent") ? "MIX" : q.lang} />
      {extra}
      <span className="over">{t(q.instructionEn, q.instructionBn)}</span>
    </div>
  );
}

/** Renders the prompt + answer UI. `reveal` switches to the graded look (ok / bad / dim). */
export function QuestionBody({ q, value, onChange, reveal, showHint, head, keys }: {
  q: QuestionPublic; value: Answer | undefined; onChange: (a: Answer) => void; reveal?: Reveal; showHint?: boolean; head?: React.ReactNode; keys?: string;
}) {
  if (q.type === "FILL_BLANK") return <FillBlank q={q} value={value} onChange={onChange} reveal={reveal} showHint={showHint} head={head} />;
  if (q.type === "MATCH") return <Match q={q} value={value} onChange={onChange} reveal={reveal} head={head} />;
  return <Choice q={q} value={value} onChange={onChange} reveal={reveal} showHint={showHint} head={head} keys={keys} />;
}

function Hint({ text }: { text: string }) {
  const { t } = useI18n();
  return (
    <div className="row g6 cap" style={{ background: "var(--c-lemon)", borderRadius: 12, padding: "8px 12px", color: "#6B5200" }}>
      <Icon name="bulb" size={16} color="#B88A00" /> <span className="bn">{t("Hint: ", "ইঙ্গিত: ")}{text}</span>
    </div>
  );
}

function Choice({ q, value, onChange, reveal, showHint, head, keys = KEYS }: { q: QuestionPublic; value?: Answer; onChange: (a: Answer) => void; reveal?: Reveal; showHint?: boolean; head?: React.ReactNode; keys?: string }) {
  const sel = value?.selectedOptionId;
  const speakable = q.type === "MCQ_MEANING" && !/[“"]/.test(q.prompt);
  const promptLang = /[ঀ-৿]/.test(q.prompt) ? "BN" : "EN";
  return (
    <>
      <div className="col g8">
        {head}
        <div className="card row between g12" style={{ padding: "22px 20px" }}>
          <h2 className={`h1${bnCls(q.prompt)}`} style={{ fontSize: q.prompt.length > 40 ? 21 : 27, overflowWrap: "anywhere" }}>{q.prompt}</h2>
          {speakable && <SpeakBtn text={q.prompt} lang={promptLang} />}
        </div>
        {showHint && q.hint && <Hint text={q.hint} />}
      </div>
      <div className="col g10" role="radiogroup" aria-label={q.instructionEn}>
        {q.options.map((o, i) => {
          let st = sel === o.id ? "sel" : "";
          if (reveal) st = o.id === reveal.correctOptionId ? "ok" : sel === o.id ? "bad" : "dim";
          return (
            <button key={o.id} type="button" role="radio" aria-checked={sel === o.id} disabled={!!reveal} className={`opt ${st}${bnCls(o.text)}`} style={{ width: "100%", textAlign: "left" }}
              onClick={() => onChange({ selectedOptionId: o.id })}>
              <span className="key">{[...keys][i]}</span><span className="grow">{o.text}</span>
              {st === "ok" && <Icon name="check" size={20} color="var(--ok)" sw={3} />}
              {st === "bad" && <Icon name="x" size={20} color="var(--bad)" sw={3} />}
            </button>
          );
        })}
      </div>
    </>
  );
}

function FillBlank({ q, value, onChange, reveal, showHint, head }: { q: QuestionPublic; value?: Answer; onChange: (a: Answer) => void; reveal?: Reveal; showHint?: boolean; head?: React.ReactNode }) {
  const { t } = useI18n();
  const chosen = q.options.find((o) => o.id === value?.selectedOptionId);
  const [a, b] = q.prompt.split(/_{3,}/);
  const ok = reveal ? reveal.correctOptionId === value?.selectedOptionId : null;
  const correct = reveal ? q.options.find((o) => o.id === reveal.correctOptionId) : null;
  return (
    <>
      {head}
      <div className="card col g16" style={{ padding: "24px 20px" }}>
        <div className={bnCls(q.prompt).trim()} style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.6 }}>
          {a}
          <button type="button" className="blank" disabled={!!reveal} aria-label={t("Blank", "শূন্যস্থান")} onClick={() => onChange({})}
            style={ok === false ? { color: "var(--bad)", borderColor: "var(--bad)", textDecoration: "line-through" } : ok ? { color: "var(--ok)", borderColor: "var(--ok)" } : undefined}>
            {chosen?.text ?? " "}
          </button>
          {ok === false && correct && <> <span className="blank" style={{ color: "var(--ok)", borderColor: "var(--ok)" }}>{correct.text}</span></>}
          {b}
        </div>
        {showHint && q.hint && <Hint text={q.hint} />}
      </div>
      <div className="row wrap g10" aria-label={t("Word bank", "শব্দ")}>
        {q.options.map((o) => {
          const used = o.id === value?.selectedOptionId;
          return (
            <button key={o.id} type="button" className={`chip${bnCls(o.text)}`} disabled={!!reveal} aria-pressed={used}
              style={{ height: 44, fontSize: 15, ...(used ? { opacity: 0.35, borderStyle: "dashed" } : {}) }}
              onClick={() => onChange(used ? {} : { selectedOptionId: o.id, answerText: o.text })}>{o.text}</button>
          );
        })}
      </div>
    </>
  );
}

function Match({ q, value, onChange, reveal, head }: { q: QuestionPublic; value?: Answer; onChange: (a: Answer) => void; reveal?: Reveal; head?: React.ReactNode }) {
  const { t, n } = useI18n();
  const [pick, setPick] = useState<{ side: "l" | "r"; id: string } | null>(null);
  useEffect(() => setPick(null), [q.id]);
  const pairs = value?.matches ?? [];
  const left = q.match?.left ?? [];
  const right = q.match?.right ?? [];
  const pairOf = (side: "l" | "r", id: string) => pairs.find((p) => (side === "l" ? p.leftId : p.rightId) === id);
  const good = (p?: { leftId: string; rightId: string }) => !!p && !!reveal?.correctMatches?.some((c) => c.leftId === p.leftId && c.rightId === p.rightId);

  const tap = (side: "l" | "r", id: string) => {
    if (reveal) return;
    const existing = pairOf(side, id);
    if (existing) { onChange({ matches: pairs.filter((p) => p !== existing) }); setPick(null); return; }
    if (!pick || pick.side === side) { setPick({ side, id }); return; }
    const pair = side === "l" ? { leftId: id, rightId: pick.id } : { leftId: pick.id, rightId: id };
    onChange({ matches: [...pairs, pair] });
    setPick(null);
  };
  const cell = (side: "l" | "r", o: { id: string; text: string }) => {
    const p = pairOf(side, o.id);
    let st = pick?.side === side && pick.id === o.id ? "sel" : p ? "ok dim" : "";
    if (reveal) st = p ? (good(p) ? "ok" : "bad") : "dim";
    const idx = p ? pairs.indexOf(p) + 1 : 0;
    return (
      <button key={side + o.id} type="button" className={`opt ${st}${bnCls(o.text)}`} disabled={!!reveal} aria-pressed={!!p || st === "sel"}
        style={{ minHeight: 66, fontSize: 14, justifyContent: "center", textAlign: "center", padding: 10, position: "relative", width: "100%" }} onClick={() => tap(side, o.id)}>
        {o.text}
        {p && !reveal && <span className="tag gray" style={{ position: "absolute", top: 4, right: 6, height: 18, fontSize: 10, padding: "0 6px" }}>{n(idx)}</span>}
      </button>
    );
  };
  return (
    <>
      {head}
      <div className="h2">{t("Tap an idiom, then its Bangla meaning", "একটা ইডিয়ম, তারপর তার বাংলা অর্থে চাপ দাও")}</div>
      <div className="grid2" style={{ gap: 10 }}>
        {left.map((l, i) => [cell("l", l), right[i] ? cell("r", right[i]) : <span key={`x${i}`} />])}
      </div>
      <div className="cap center">{t(`${pairs.length} of ${left.length} matched`, `${n(left.length)}টার মধ্যে ${n(pairs.length)}টা মিলেছে`)}</div>
    </>
  );
}
