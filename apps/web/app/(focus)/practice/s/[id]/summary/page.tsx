"use client";
/* 20 Practice summary — score, XP, streak, next reviews, mission task update. */
import Link from "next/link";
import { use } from "react";
import { Art, Confetti } from "@/components/art";
import { Icon } from "@/components/icon";
import { BackBtn, ErrorState, Loading, Tg } from "@/components/kit";
import { bnCls } from "@/components/learn";
import { LevelChip } from "@/components/practice";
import { useI18n } from "@/lib/i18n";
import { usePracticeSummary } from "@/lib/api/hooks";

export default function Summary({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, n, say } = useI18n();
  const q = usePracticeSummary(id);
  if (q.isError) return <div className="sessionwrap"><div className="topbar"><BackBtn icon="x" flat href="/home" /></div><div className="content"><ErrorState error={q.error} retry={() => q.refetch()} /></div></div>;
  if (!q.data) return <div className="sessionwrap"><div className="topbar"><BackBtn icon="x" flat href="/home" /></div><div className="content"><Loading /></div></div>;
  const s = q.data;
  const great = s.answered === 0 || s.accuracy >= 60;
  const msg = say(great ? "practice.summary_great" : "practice.summary_low");
  const mt = s.missionTask;
  const doneHref = mt ? (mt.missionCompleted && mt.certificateId ? `/missions/complete?cert=${mt.certificateId}` : mt.dayCompleted ? "/missions/today?done=1" : "/missions/today") : "/home";
  const nextIn = (d: number) => (d <= 1 ? t("Next review tomorrow", "আবার দেখাবে আগামীকাল") : t(`Next review in ${d} days`, `${n(d)} দিন পর আবার দেখাবে`));
  return (
    <div className="sessionwrap">
      <div className="topbar"><BackBtn icon="x" flat href={doneHref} /></div>
      <div className="content" style={{ gap: 16 }}>
        <section className="col g8" style={{ alignItems: "center", textAlign: "center", position: "relative" }}>
          {great && <Confetti />}
          <div style={{ height: 118, display: "grid", placeItems: "center" }}><Art name="trophy" size={118} /></div>
          <h1 className="h1">{msg.title}</h1>
          {msg.body && <div className="body">{msg.body}</div>}
          <div className="row g6"><span className="tag gray" style={{ height: 26, fontSize: 13 }}>{t(`${s.correct}/${s.total} correct`, `${n(s.total)}টার মধ্যে ${n(s.correct)}টা ঠিক`)}</span><LevelChip level={s.level} /></div>
        </section>
        <div className="row g8">
          <div className="card peach grow col g4 center" style={{ padding: 12, alignItems: "center", flex: 1 }}><div className="h2" style={{ color: "var(--accent-700)" }}>+{n(s.xpEarned)}</div><div className="cap" style={{ color: "#9A5A1A" }}>XP</div></div>
          <div className="card mint grow col g4 center" style={{ padding: 12, alignItems: "center", flex: 1 }}><div className="h2" style={{ color: "var(--brand)" }}>{n(s.masteredCount)}</div><div className="cap" style={{ color: "#2D6B58" }}>{t("Mastered", "আয়ত্তে")}</div></div>
          <div className="card rose grow col g4 center" style={{ padding: 12, alignItems: "center", flex: 1 }}><div className="row g4"><Art name="flame" size={22} /><span className="h2" style={{ color: "var(--bad-ink)" }}>{n(s.streak.current)}</span></div><div className="cap" style={{ color: "#9A3A3A" }}>{t("Day streak", "দিনের স্ট্রিক")}</div></div>
        </div>
        {s.streak.extendedToday && <div className="card tint row g10"><Art name="flame" size={20} /><span className="cap" style={{ color: "var(--brand-700)" }}>{say("streak.kept", { n: s.streak.current }).title}</span></div>}
        {s.leveledUp && <div className="card lemon row g10"><Icon name="star" size={18} color="#B88A00" fill="#FFD60A" /><span className="cap" style={{ color: "#6B5200" }}><b>{t(`Level ${s.xp.level}!`, `লেভেল ${n(s.xp.level)}!`)}</b> {t("You levelled up.", "তুমি পরের লেভেলে উঠেছ।")}</span></div>}
        {(s.finishBonusXp > 0 || s.streakBonusXp > 0) && (
          <div className="cap center">{s.finishBonusXp > 0 && t(`+${s.finishBonusXp} finish bonus`, `+${n(s.finishBonusXp)} শেষ করার বোনাস`)}{s.streakBonusXp > 0 && ` · ${t(`+${s.streakBonusXp} streak bonus`, `+${n(s.streakBonusXp)} স্ট্রিক বোনাস`)}`}</div>
        )}
        {mt && (
          <div className="card tint row g10">
            <div className="sym brand"><Icon name="flag" size={16} color="#fff" sw={2.4} /></div>
            <div className="grow cap" style={{ color: "var(--brand-700)" }}>
              <b>{mt.completed ? t("Mission task done:", "মিশনের কাজ শেষ:") : t("Mission task:", "মিশনের কাজ:")}</b> {t(`${Math.min(mt.progress, mt.targetCount)}/${mt.targetCount}`, `${n(Math.min(mt.progress, mt.targetCount))}/${n(mt.targetCount)}`)}
            </div>
            {mt.completed && <Icon name="check" size={18} color="var(--brand)" sw={3} />}
          </div>
        )}
        {s.items.length > 0 && (
          <div className="list">
            {s.items.map((x) => (
              <Link key={x.item.id} href={`/learn/${x.item.slug}`} className="li tap">
                <div className="grow" style={{ minWidth: 0 }}><div className={`h3 clamp1${bnCls(x.item.text)}`}>{x.item.text}</div><div className="cap">{nextIn(x.intervalDays)}</div></div>
                <Tg cls={x.isCorrect ? "ok" : "bad"}>{x.isCorrect ? t("Good", "ভালো") : t("Missed", "ভুল")}</Tg>
              </Link>
            ))}
          </div>
        )}
      </div>
      <div className="bottom dock" style={{ flexDirection: "row" }}>
        <Link href={`/practice?mode=${s.mode === "MISSION" ? "QUIZ" : s.mode}`} className="btn sec">{t("Practice again", "আবার প্র্যাকটিস")}</Link>
        <Link href={doneHref} className="btn">{t("Done", "শেষ")}</Link>
      </div>
    </div>
  );
}
