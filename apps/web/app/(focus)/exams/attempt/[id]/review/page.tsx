"use client";
/* 26 Answer review — All / Wrong / Flagged, explanation per question, save wrong items for practice. */
import { use, useMemo, useState } from "react";
import type { ExamAttemptQuestion } from "@phrase/shared/api";
import { Icon } from "@/components/icon";
import { Empty, ErrorState, Loading, Seg, Tg, Topbar, useToast } from "@/components/kit";
import { bnCls } from "@/components/learn";
import { useI18n } from "@/lib/i18n";
import { useAttempt, useBookmark } from "@/lib/api/hooks";

type F = "ALL" | "WRONG" | "FLAGGED";

function readFlags(id: string): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(`phrase.flags.${id}`) ?? "[]")); } catch { return new Set(); }
}

function yourAnswer(q: ExamAttemptQuestion): string | null {
  const a = q.answer;
  if (!a) return null;
  if (q.type === "MATCH") return a.matches?.length ? `${a.matches.length} / ${q.match?.left.length ?? 0}` : null;
  return q.options.find((o) => o.id === a.selectedOptionId)?.text ?? a.answerText ?? null;
}

export default function Review({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, n } = useI18n();
  const toast = useToast();
  const q = useAttempt(id);
  const bookmark = useBookmark();
  const [f, setF] = useState<F>("WRONG");
  const [added, setAdded] = useState(false);
  const flags = useMemo(() => (typeof window === "undefined" ? new Set<string>() : readFlags(id)), [id]);
  if (q.isError) return <div className="page"><Topbar title={t("Review answers", "উত্তর দেখো")} backHref={`/exams/attempt/${id}/result`} /><ErrorState error={q.error} retry={() => q.refetch()} /></div>;
  if (!q.data) return <div className="page"><Topbar title={t("Review answers", "উত্তর দেখো")} backHref={`/exams/attempt/${id}/result`} /><Loading /></div>;
  const qs = q.data.questions.map((x, i) => ({ x, no: i + 1 }));
  const wrong = qs.filter(({ x }) => x.review && !x.review.isCorrect);
  const flagged = qs.filter(({ x }) => flags.has(x.id));
  const list = f === "ALL" ? qs : f === "WRONG" ? wrong : flagged;
  const wrongItems = [...new Set(wrong.map(({ x }) => x.review?.item?.id).filter(Boolean) as string[])];

  const addAll = async () => {
    await Promise.all(wrongItems.map((itemId) => bookmark.mutateAsync({ id: itemId, bookmarked: true })));
    setAdded(true);
    toast({ title: t(`${wrongItems.length} items saved for practice`, `${n(wrongItems.length)}টা আইটেম প্র্যাকটিসের জন্য রাখা হলো`), icon: "bookmark" });
  };

  return (
    <div className="page">
      <Topbar title={t("Review answers", "উত্তর দেখো")} backHref={`/exams/attempt/${id}/result`} />
      <Seg value={f} onChange={setF} label={t("Filter", "ফিল্টার")} options={[
        { id: "ALL", label: t(`All ${qs.length}`, `সব ${n(qs.length)}`) },
        { id: "WRONG", label: t(`Wrong ${wrong.length}`, `ভুল ${n(wrong.length)}`) },
        { id: "FLAGGED", label: t(`Flagged ${flagged.length}`, `চিহ্নিত ${n(flagged.length)}`) },
      ]} />
      {list.length === 0 && <Empty icon={f === "WRONG" ? "check" : "flag"} title={f === "WRONG" ? t("No wrong answers. Brilliant!", "কোনো ভুল নেই। দারুণ!") : t("Nothing here", "এখানে কিছু নেই")} />}
      {list.map(({ x, no }) => {
        const r = x.review;
        const ok = !!r?.isCorrect;
        const yours = yourAnswer(x);
        const right = r?.correctAnswer ?? x.options.find((o) => o.id === r?.correctOptionId)?.text ?? null;
        return (
          <article key={x.id} className="card col g10">
            <div className="row between"><span className="over">{t(`Question ${no}`, `প্রশ্ন ${n(no)}`)}</span>
              <Tg cls={ok ? "ok" : "bad"}>{ok ? t("Correct", "ঠিক") : yours ? t("Wrong", "ভুল") : t("Skipped", "বাদ")}</Tg></div>
            <div className={`h2${bnCls(x.prompt)}`} style={{ overflowWrap: "anywhere" }}>{x.prompt}</div>
            {!ok && (
              <div className={`opt bad${bnCls(yours ?? "")}`} style={{ minHeight: 48, padding: "10px 14px" }}>
                <Icon name="x" size={18} color="var(--bad)" sw={3} /><span className="grow">{yours ?? "—"}</span><span className="cap">{t("Your answer", "তোমার উত্তর")}</span>
              </div>
            )}
            {right && (
              <div className={`opt ok${bnCls(right)}`} style={{ minHeight: 48, padding: "10px 14px" }}>
                <Icon name="check" size={18} color="var(--ok)" sw={3} /><span className="grow">{right}</span><span className="cap">{t("Correct", "সঠিক")}</span>
              </div>
            )}
            {(r?.explanation || r?.item) && (
              <div className="row g8 cap" style={{ alignItems: "flex-start" }}>
                <Icon name="bulb" size={16} color="var(--accent-700)" />
                <span className={`grow${bnCls(r?.explanation ?? r?.item?.meaningBn ?? "")}`} style={{ color: "var(--ink-2)" }}>
                  {r?.item && !r.explanation?.includes(r.item.text) && <><b>{r.item.text}</b> = <span className="bn">{r.item.meaningBn}</span>{r.explanation ? " — " : ""}</>}{r?.explanation}
                </span>
              </div>
            )}
          </article>
        );
      })}
      {wrongItems.length > 0 && (
        <div className="bottom dock">
          <button type="button" className="btn sec" disabled={added || bookmark.isPending} onClick={addAll}>
            <Icon name={added ? "check" : "plus"} size={18} /> {added ? t("Saved to your list", "তোমার তালিকায় রাখা হয়েছে") : t(`Add ${wrongItems.length} wrong items to practice`, `ভুল ${n(wrongItems.length)}টা প্র্যাকটিসে যোগ করো`)}
          </button>
        </div>
      )}
    </div>
  );
}
