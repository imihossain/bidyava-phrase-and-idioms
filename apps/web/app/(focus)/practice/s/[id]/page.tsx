"use client";
/* 14 flashcard · 15 MCQ · 16/17 feedback · 18 fill blank · 19 match — one practice session. */
import { useRouter } from "next/navigation";
import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AnswerPracticeResponse, PracticeQuestion, FlashRating } from "@phrase/shared/api";
import { Art } from "@/components/art";
import { Icon } from "@/components/icon";
import { ErrorState, Loading, TrackTag, useToast } from "@/components/kit";
import { SpeakBtn, bnCls } from "@/components/learn";
import { LevelChip, SessionTop } from "@/components/practice";
import { QuestionBody, QuestionHead, isAnswered, type Answer } from "@/components/question";
import { useI18n } from "@/lib/i18n";
import { useAnswerPractice, usePracticeSession } from "@/lib/api/hooks";

const SRS: { r: FlashRating; en: string; bn: string; d: number; bg: string; fg: string }[] = [
  { r: "AGAIN", en: "Again", bn: "আবার", d: 1, bg: "var(--c-rose)", fg: "var(--bad-ink)" },
  { r: "HARD", en: "Hard", bn: "কঠিন", d: 2, bg: "var(--c-peach)", fg: "var(--accent-700)" },
  { r: "GOOD", en: "Good", bn: "ভালো", d: 4, bg: "var(--c-mint)", fg: "var(--brand)" },
  { r: "EASY", en: "Easy", bn: "সহজ", d: 9, bg: "var(--c-sky)", fg: "var(--en)" },
];

export default function Session({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, n, say } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const s = usePracticeSession(id);
  const answer = useAnswerPractice(id);
  const leaving = useRef(false);
  const [idx, setIdx] = useState<number | null>(null);
  const [value, setValue] = useState<Answer | undefined>();
  const [fb, setFb] = useState<AnswerPracticeResponse | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [combo, setCombo] = useState(0);
  const [left, setLeft] = useState<number | null>(null);
  const shownAt = useRef(Date.now());

  const qs = s.data?.questions ?? [];
  useEffect(() => {
    if (s.data && idx === null) {
      const done = new Set(s.data.answeredQuestionIds);
      const first = s.data.questions.findIndex((q) => !done.has(q.id));
      if (first < 0) router.replace(`/practice/s/${id}/summary`); else setIdx(first);
    }
  }, [s.data, idx, id, router]);

  const q: PracticeQuestion | undefined = idx !== null ? qs[idx] : undefined;
  const flash = s.data?.mode === "FLASHCARD";
  const limit = s.data?.timeLimitSec ?? null;

  useEffect(() => { shownAt.current = Date.now(); setLeft(limit); }, [q?.id, limit]);

  const toggleFlip = useCallback(() => {
    setFlipped((f) => !f);
    setRevealed(true);
  }, []);

  const next = useCallback(() => {
    if (idx === null) return;
    // last question: keep the answered card on screen while the summary loads (no second answer for the same card)
    if (idx + 1 >= qs.length) { leaving.current = true; router.replace(`/practice/s/${id}/summary`); return; }
    setFb(null); setValue(undefined); setRevealed(false); setFlipped(false);
    setIdx(idx + 1); window.scrollTo({ top: 0 });
  }, [idx, qs.length, id, router]);

  const submit = useCallback((v: Answer | undefined, rating?: FlashRating) => {
    if (!q || answer.isPending || fb || leaving.current) return;
    answer.mutate({ questionId: q.id, ...(v ?? {}), rating, timeMs: Date.now() - shownAt.current }, {
      onSuccess: (r) => {
        if (r.missionTask?.completed && r.missionTask.progress === r.missionTask.targetCount) toast({ title: t("Mission task done", "মিশনের কাজ শেষ"), icon: "flag" });
        if (rating) { next(); return; }
        setCombo((c) => (r.isCorrect ? c + 1 : 0));
        setFb(r);
      },
    });
  }, [q, answer, fb, next, toast, t]);

  // HARD: 20-second timer per question; time-out submits whatever is selected.
  useEffect(() => {
    if (left === null || fb || flash || !q) return;
    if (left <= 0) { submit(value); return; }
    const h = setTimeout(() => setLeft((x) => (x === null ? x : x - 1)), 1000);
    return () => clearTimeout(h);
  }, [left, fb, flash, q, submit, value]);

  // Keyboard: A–D / 1–4 pick, Enter checks or continues, Space flips a card.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!q || (e.target as HTMLElement)?.tagName === "INPUT") return;
      if (flash) {
        if (e.key === " " || e.key === "Enter") { e.preventDefault(); toggleFlip(); }
        else if (revealed && /^[1-4]$/.test(e.key)) submit(undefined, SRS[Number(e.key) - 1].r);
        return;
      }
      if (e.key === "Enter") { e.preventDefault(); if (fb) next(); else if (isAnswered(q, value)) submit(value); return; }
      if (fb || q.type === "MATCH" || q.type === "FILL_BLANK") return;
      const i = "abcd".indexOf(e.key.toLowerCase()) >= 0 ? "abcd".indexOf(e.key.toLowerCase()) : "1234".indexOf(e.key);
      if (i >= 0 && q.options[i]) setValue({ selectedOptionId: q.options[i].id });
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [q, flash, revealed, fb, value, submit, next, toggleFlip]);

  const head = useMemo(() => q && <QuestionHead q={q} extra={<LevelChip level={s.data?.level ?? null} />} />, [q, s.data?.level]);

  if (s.isError) return <div className="sessionwrap"><SessionTop n={0} total={1} /><div className="content"><ErrorState error={s.error} retry={() => s.refetch()} /></div></div>;
  if (!s.data || !q || idx === null) return <div className="sessionwrap"><SessionTop n={0} total={1} /><div className="content"><Loading /></div></div>;

  const showHint = s.data.hintPolicy === "ALWAYS" || (s.data.hintPolicy === "AFTER_WRONG" && !!fb && !fb.isCorrect);
  const ok = fb?.isCorrect;

  return (
    <div className="sessionwrap">
      <SessionTop n={idx + (fb || revealed ? 1 : 0)} total={qs.length} combo={combo} timer={flash || fb ? null : left} />
      <div className="content" style={{ gap: 20 }}>
        {flash && q.card ? (
          <>
            <div className="flash-scene">
              <div
                className={`flash-card${flipped ? " flipped" : ""}`}
                role="button"
                tabIndex={0}
                aria-pressed={flipped}
                aria-label={flipped ? t("Show front of card", "কার্ডের সামনের দিক দেখাও") : t("Flip card to see answer", "উত্তর দেখতে কার্ড উল্টাও")}
                onClick={toggleFlip}
                onKeyDown={(e) => {
                  if (e.key === " " || e.key === "Enter") {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleFlip();
                  }
                }}
              >
                <section className="card flash-face front" aria-hidden={flipped}>
                  <div className="flash-top">
                    <div className="row g6"><TrackTag k={q.card.item.lang} /><LevelChip level={s.data.level} /></div>
                    <span className="flash-hint"><Icon name="rotate" size={12} /> {t("Tap to flip", "উল্টাতে চাপো")}</span>
                  </div>
                  <div className="flash-body">
                    <div className={`idiom${bnCls(q.card.item.text)}`} style={{ fontSize: "clamp(24px, 5vw, 36px)", lineHeight: 1.25, overflowWrap: "break-word", wordBreak: "normal", textWrap: "balance", maxWidth: "100%" }}>{q.card.item.text}</div>
                    <SpeakBtn text={q.card.item.text} lang={q.card.item.lang} />
                    <div className="cap">{t("Try to recall the meaning, then tap to flip", "অর্থটা মনে করার চেষ্টা করো, তারপর উল্টাও")}</div>
                  </div>
                </section>
                <section className="card flash-face back" aria-hidden={!flipped} aria-live="polite">
                  <div className="flash-top">
                    <span className={`cap clamp1${bnCls(q.card.item.text)}`} style={{ fontWeight: 700, fontSize: 13.5, color: "var(--brand)", textAlign: "left" }}>{q.card.item.text}</span>
                    <span className="flash-hint"><Icon name="rotate" size={12} /> {t("Tap to flip back", "সামনে ফিরতে চাপো")}</span>
                  </div>
                  <div className="divider" style={{ width: "100%", background: "rgba(11, 138, 111, .16)", flexShrink: 0 }} />
                  <div className="flash-body">
                    <div className="h2" style={{ overflowWrap: "break-word", textWrap: "balance", maxWidth: "100%" }}>{q.card.item.meaningEn}</div>
                    <div className="body bn" style={{ overflowWrap: "break-word", textWrap: "balance", maxWidth: "100%" }}>{q.card.item.meaningBn}</div>
                    {q.card.example && <div className={`card cap${bnCls(q.card.example.sentence)}`} style={{ textAlign: "center", color: "var(--ink-2)", background: "#fff", boxShadow: "none", width: "100%", borderRadius: 18, overflowWrap: "break-word" }}>“{q.card.example.sentence}”</div>}
                    {q.card.equivalent && <div className="cap row g6" style={{ flexWrap: "wrap", justifyContent: "center", background: "rgba(11, 138, 111, .1)", color: "var(--brand)", padding: "6px 12px", borderRadius: 999, fontWeight: 600 }}><Icon name="swap" size={13} /> <span className={bnCls(q.card.equivalent.text)}>{q.card.equivalent.text}</span></div>}
                  </div>
                </section>
              </div>
            </div>
          </>
        ) : (
          <QuestionBody q={q} value={value} onChange={setValue} head={head} showHint={showHint && !fb}
            reveal={fb ? { correctOptionId: fb.correctOptionId, correctMatches: fb.correctMatches } : null} />
        )}
      </div>

      {flash ? (
        <div className="bottom dock" style={{ paddingTop: 12 }}>
          {revealed ? (
            <div className="srs-panel a-slide">
              <div className="cap center" style={{ fontWeight: 600, color: "var(--ink-2)" }}>{say("srs.prompt").title}</div>
              <div className="srs-row">
                {SRS.map((b, i) => (
                  <button key={b.r} type="button" className="srs-btn" disabled={answer.isPending} aria-keyshortcuts={String(i + 1)} onClick={() => submit(undefined, b.r)}
                    style={{ background: b.bg, color: b.fg }}>
                    <span>{t(b.en, b.bn)}</span>
                    <span className="srs-day">{t(`${b.d}d`, `${n(b.d)} দিন`)}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : <button type="button" className="btn" onClick={toggleFlip}><Icon name="rotate" size={18} /> {t("Show answer", "উত্তর দেখাও")}</button>}
        </div>
      ) : fb ? (
        <div className={`feedback ${ok ? "ok" : "bad"} a-slide`} role="status" aria-live="assertive">
          <div className="row g10" style={{ margin: "-6px 0 -6px -8px" }}>
            <Art name={ok ? "checkBadge" : "xBadge"} size={56} />
            <div className="grow"><div className="h2" style={{ color: ok ? "var(--ok)" : "var(--bad-ink)" }}>{ok ? (combo >= 3 ? say("answer.combo", { n: combo }).title : say("answer.correct").title) : say("answer.wrong").title}</div></div>
            {ok && fb.xpEarned > 0 && <span className="pill fire" style={{ background: "#fff" }}><Art name="sparkle" size={18} /> +{n(fb.xpEarned)} XP</span>}
          </div>
          {!ok && fb.correctAnswer && (
            <div className="body" style={{ color: "#7a2326" }}>
              {fb.item ? <><b className={bnCls(fb.item.text)}>{fb.item.text}</b> = <span className="bn">{fb.item.meaningBn}</span></> : null}
              {fb.item && fb.correctAnswer !== fb.item.meaningBn ? <> — {t("answer", "উত্তর")}: <b className={bnCls(fb.correctAnswer)}>{fb.correctAnswer}</b></> : null}
              {!fb.item && <b className={bnCls(fb.correctAnswer)}>{fb.correctAnswer}</b>}
            </div>
          )}
          {fb.explanation && <div className={`body${bnCls(fb.explanation)}`} style={{ color: ok ? "#1d5a35" : "#7a2326" }}>{t("Example: ", "উদাহরণ: ")}<i>{fb.explanation}</i></div>}
          {!ok && fb.hint && showHint && <div className="cap bn" style={{ color: "#7a2326" }}>{t("Hint: ", "ইঙ্গিত: ")}{fb.hint}</div>}
          {!ok && <div className="cap" style={{ color: "#7a2326" }}>{say("answer.wrong").body}</div>}
          <button type="button" className={`btn ${ok ? "ok" : "bad"}`} onClick={next} autoFocus>{ok ? t("Continue", "চালিয়ে যাও") : t("Got it", "বুঝেছি")}</button>
        </div>
      ) : (
        <div className="bottom dock">
          {answer.isError && <ErrorState error={answer.error} compact />}
          <button type="button" className="btn" disabled={!isAnswered(q, value) || answer.isPending} onClick={() => submit(value)}>{t("Check", "যাচাই করো")}</button>
        </div>
      )}
    </div>
  );
}
