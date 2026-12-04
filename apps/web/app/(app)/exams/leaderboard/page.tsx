"use client";
/* 27 Leaderboard — This week / All time (XP) / This exam (?exam=<id>). */
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import type { LeaderboardEntry } from "@phrase/shared/api";
import { Empty, ErrorState, Loading, Seg, Topbar } from "@/components/kit";
import { Podium, avColor } from "@/components/exam";
import { useI18n } from "@/lib/i18n";
import { useExamLeaderboard, useXpLeaderboard } from "@/lib/api/hooks";

type Tab = "week" | "all" | "exam";

function Board() {
  const { t, n } = useI18n();
  const examId = useSearchParams().get("exam") ?? undefined;
  const [tab, setTab] = useState<Tab>(examId ? "exam" : "week");
  const xp = useXpLeaderboard(tab === "all" ? "all" : "week");
  const ex = useExamLeaderboard(tab === "exam" ? examId : undefined);
  const q = tab === "exam" ? ex : xp;
  const unit = tab === "exam" ? t("pts", "নম্বর") : "XP";
  const fmt = (e: LeaderboardEntry) => (tab === "exam" && e.totalMarks ? n(`${e.score}/${e.totalMarks}`) : n(e.score.toLocaleString("en-US")));
  const opts: { id: Tab; label: string }[] = [{ id: "week", label: t("This week", "এই সপ্তাহ") }, { id: "all", label: t("All time", "সব সময়") }];
  if (examId) opts.push({ id: "exam", label: t("This exam", "এই পরীক্ষা") });
  const items = q.data?.items ?? [];
  const [p1, p2, p3] = items;
  const rest = items.slice(3, 10);
  const me = q.data?.me;
  return (
    <div className="page">
      <Topbar title={t("Leaderboard", "লিডারবোর্ড")} backHref="/exams" />
      <Seg value={tab} onChange={setTab} options={opts} label={t("Period", "সময়")} />
      {q.isError ? <ErrorState error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : items.length === 0 ? (
        <Empty icon="trophy" title={t("No one here yet", "এখনো কেউ নেই")} body={t("Be the first on the board.", "বোর্ডে প্রথম হও।")} />
      ) : (
        <>
          <div className="row" style={{ alignItems: "flex-end", gap: 10, marginTop: 6 }}>
            {p2 && <Podium e={p2} place={2} unit={unit} />}
            {p1 && <Podium e={p1} place={1} unit={unit} />}
            {p3 && <Podium e={p3} place={3} unit={unit} />}
          </div>
          {rest.length > 0 && (
            <div className="list" style={{ marginTop: -14, position: "relative" }}>
              {rest.map((e) => (
                <div key={e.userId} className="li" style={e.isMe ? { background: "var(--brand-50)" } : undefined}>
                  <b className="muted" style={{ width: 22 }}>{n(e.rank)}</b>
                  <div className="avatar" style={{ width: 36, height: 36, fontSize: 14, background: avColor(e.name) }}>{e.name.charAt(0)}</div>
                  <div className="h3 grow clamp1">{e.isMe ? t(`You · ${e.name}`, `তুমি · ${e.name}`) : e.name}</div>
                  <b>{fmt(e)}</b>
                </div>
              ))}
            </div>
          )}
          {me && me.rank > 3 && !rest.some((x) => x.isMe) && (
            <div className="card row g12" style={{ background: "var(--g-brand)", color: "#fff", boxShadow: "0 10px 24px rgba(11,138,111,.3)" }}>
              <b style={{ minWidth: 30 }}>#{n(me.rank)}</b>
              <div className="avatar" style={{ width: 36, height: 36, fontSize: 14 }}>{me.name.charAt(0)}</div>
              <div className="grow"><div className="h3">{t(`You · ${me.name}`, `তুমি · ${me.name}`)}</div>
                <div style={{ fontSize: 12, opacity: 0.8 }}>{t(`of ${q.data.total.toLocaleString("en-US")}`, `${n(q.data.total.toLocaleString("en-US"))} জনের মধ্যে`)}</div></div>
              <b>{fmt(me)}</b>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<div className="page"><Loading /></div>}><Board /></Suspense>;
}
