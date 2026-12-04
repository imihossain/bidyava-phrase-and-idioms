"use client";
/* 21 Exams — list: track chips, weekly challenge hero, practice exams. */
import Link from "next/link";
import { useState } from "react";
import type { Difficulty, Track } from "@phrase/shared/api";
import { Icon } from "@/components/icon";
import { Empty, ErrorState, Skel, Topbar } from "@/components/kit";
import { ExamCard, avColor } from "@/components/exam";
import { useI18n } from "@/lib/i18n";
import { useExams } from "@/lib/api/hooks";

type F = "ALL" | Track | "MODEL";
/** Time left until the weekly round closes (`endsAt` from the API). */
function endsIn(endsAt: string | null) {
  const h = endsAt ? Math.max(0, Math.round((Date.parse(endsAt) - Date.now()) / 3_600_000)) : 0;
  return { d: Math.floor(h / 24), h: h % 24 };
}

export default function Exams() {
  const { t, n } = useI18n();
  const [f, setF] = useState<F>("ALL");
  const q = useExams(f === "ALL" || f === "MODEL" ? (f === "MODEL" ? { difficulty: "ADVANCED" as Difficulty } : undefined) : { track: f });
  const all = q.data?.items ?? [];
  const weekly = f === "ALL" || f === "MIXED" ? all.find((e) => e.weekly) : undefined;
  const list = all.filter((e) => e !== weekly);
  const end = endsIn(weekly?.endsAt ?? null);
  const chips: { id: F; label: string; bn?: boolean }[] = [
    { id: "ALL", label: t("All", "সব") }, { id: "ENGLISH", label: t("English", "ইংলিশ") }, { id: "BANGLA", label: "বাংলা", bn: true },
    { id: "MIXED", label: t("Mixed", "মিক্সড") }, { id: "MODEL", label: t("Model tests", "মডেল টেস্ট") },
  ];
  return (
    <div className="page wide">
      <Topbar big back={false} title={t("Exams", "পরীক্ষা")}
        right={<Link href="/exams/leaderboard" className="iconbtn" aria-label={t("Leaderboard", "লিডারবোর্ড")}><Icon name="trophy" size={20} /></Link>} />
      <div className="chips" role="radiogroup" aria-label={t("Filter", "ফিল্টার")}>
        {chips.map((c) => (
          <button key={c.id} type="button" role="radio" aria-checked={f === c.id} className={`chip${f === c.id ? " on" : ""}${c.bn ? " bn" : ""}`} onClick={() => setF(c.id)}>{c.label}</button>
        ))}
      </div>
      {q.isError && <ErrorState error={q.error} retry={() => q.refetch()} />}
      {weekly && (
        <Link href={`/exams/${weekly.slug}`} className="hero purple cardlink" style={{ display: "block" }}>
          <div className="deco" />
          <div className="row between">
            <span className="tag glass">{t("WEEKLY CHALLENGE", "সাপ্তাহিক চ্যালেঞ্জ")}</span>
            <span className="row g4 nowrap" style={{ fontSize: 12, opacity: 0.85 }}><Icon name="clock" size={13} /> {t(`ends in ${end.d}d ${end.h}h`, `শেষ হবে ${n(end.d)} দিন ${n(end.h)} ঘণ্টায়`)}</span>
          </div>
          <div className="h2" style={{ margin: "10px 0 4px" }}>{t(weekly.titleEn, weekly.titleBn)}</div>
          <div style={{ fontSize: 13, opacity: 0.85 }}>{t(`${weekly.questionCount} mixed questions · ${weekly.durationMin} min`, `${n(weekly.questionCount)}টা মিক্সড প্রশ্ন · ${n(weekly.durationMin)} মিনিট`)}</div>
          <div className="row between" style={{ marginTop: 14 }}>
            <div className="row" style={{ gap: 0 }}>
              {["N", "T", "F"].map((x) => <div key={x} className="avatar" style={{ width: 28, height: 28, fontSize: 11, marginRight: -8, border: "2px solid #5A3FC9", background: avColor(x + "x") }}>{x}</div>)}
            </div>
            <span className="btn sm white" style={{ width: "auto", color: "#5A3FC9" }}>{weekly.inProgressAttemptId ? t("Resume", "চালিয়ে যাও") : t("Join free", "ফ্রি যোগ দাও")}</span>
          </div>
        </Link>
      )}
      <div className="row between"><span className="over">{t("Practice exams", "প্র্যাকটিস পরীক্ষা")}</span></div>
      {!q.data && !q.isError ? (
        <div className="grid-cards"><Skel h={150} /><Skel h={150} /><Skel h={150} /></div>
      ) : list.length === 0 && !weekly ? (
        <Empty icon="clipboard" title={t("No exams here yet", "এখানে এখনো পরীক্ষা নেই")} body={t("Try another filter.", "অন্য ফিল্টার দেখো।")} />
      ) : (
        <div className="grid-cards">{list.map((e, i) => <ExamCard key={e.id} e={e} hot={i === 0 && f === "ALL"} />)}</div>
      )}
    </div>
  );
}
