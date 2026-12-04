"use client";
/* Exam pieces shared by 21–27 (exam_card, kv, stat, podium from design/src/screens_b.py). */
import Link from "next/link";
import type { ExamSummary, LeaderboardEntry } from "@phrase/shared/api";
import { Icon, type IconName } from "./icon";
import { Art } from "./art";
import { Tg, TrackTag } from "./kit";
import { bnCls } from "./learn";
import { DIFF_LABEL, useI18n } from "@/lib/i18n";

export function Kv({ icon, label, value }: { icon: IconName; label: string; value: React.ReactNode }) {
  return (
    <div className="card flat col g4" style={{ padding: "12px 14px" }}>
      <div className="row g6 cap"><Icon name={icon} size={14} /> {label}</div>
      <div className="h3">{value}</div>
    </div>
  );
}

export function Stat({ v, label, color = "var(--ink)", className = "", style }: { v: React.ReactNode; label: React.ReactNode; color?: string; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`card grow col g4 center ${className}`} style={{ padding: "12px 8px", alignItems: "center", flex: 1, ...style }}>
      <div className="h2" style={{ color }}>{v}</div><div className="cap">{label}</div>
    </div>
  );
}

export function ExamCard({ e, hot }: { e: ExamSummary; hot?: boolean }) {
  const { t, n } = useI18n();
  const title = t(e.titleEn, e.titleBn);
  const cta = e.inProgressAttemptId ? t("Resume", "চালিয়ে যাও") : e.locked ? t("Locked", "শেষ") : t("Start", "শুরু");
  return (
    <Link href={`/exams/${e.slug}`} className="card col g10 cardlink">
      <div className="row between">
        <div className="row g6"><TrackTag k={e.track} />{hot && <Tg cls="warn"><Art name="flame" size={13} /> {t("Popular", "জনপ্রিয়")}</Tg>}</div>
        {e.isFree && <Tg cls="ok">{t("FREE", "ফ্রি")}</Tg>}
      </div>
      <div className={`h3${bnCls(title)}`} style={{ fontSize: 17 }}>{title}</div>
      <div className="row g12 cap nowrap" style={{ flexWrap: "wrap", rowGap: 4 }}>
        <span className="row g4"><Icon name="file" size={13} /> {t(`${e.questionCount} Qs`, `${n(e.questionCount)}টা প্রশ্ন`)}</span>
        <span className="row g4"><Icon name="clock" size={13} /> {t(`${e.durationMin} min`, `${n(e.durationMin)} মিনিট`)}</span>
        <span>{t(...DIFF_LABEL[e.difficulty])}</span>
      </div>
      <div className="row between">
        {e.myBest ? <span className="cap">{t("Best", "সেরা")} <b style={{ color: e.myBest.passed ? "var(--ok)" : "var(--bad)" }}>{n(`${e.myBest.score}/${e.totalMarks}`)}</b></span>
          : <span className="cap">{t("Not attempted", "এখনো দাওনি")}</span>}
        <span className={`btn sm ${e.inProgressAttemptId ? "" : "sec"}`} style={{ width: "auto" }}>{cta} <Icon name="right" size={14} /></span>
      </div>
    </Link>
  );
}

const MEDAL = { 1: "linear-gradient(140deg,#FFE066,#FFAA00)", 2: "linear-gradient(140deg,#E9E9EE,#AEAEB2)", 3: "linear-gradient(140deg,#F2B27A,#C8762F)" } as const;
const AV = ["#F5A524", "#2F5BEA", "#16A34A", "#E5484D", "#7A4CE0", "#0EA5A4", "#DB2777"];
export const avColor = (s: string) => AV[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % AV.length];

export function Podium({ e, place, unit }: { e: LeaderboardEntry; place: 1 | 2 | 3; unit: string }) {
  const { n } = useI18n();
  const sz = place === 1 ? 58 : 50;
  const h = place === 1 ? 104 : place === 2 ? 76 : 58;
  return (
    <div className="col g6 grow" style={{ alignItems: "center", flex: 1, minWidth: 0 }}>
      <div className="avatar" style={{ width: sz, height: sz, background: avColor(e.name), fontSize: 18, boxShadow: "0 0 0 3px #fff" }}>{e.name.charAt(0)}</div>
      <div className="h3 clamp1" style={{ fontSize: 14, maxWidth: "100%" }}>{e.isMe ? `${e.name} ★` : e.name}</div>
      <div className="cap nowrap">{n(e.score.toLocaleString("en-US"))} {unit}</div>
      <div style={{ width: "100%", height: h, borderRadius: "16px 16px 0 0", background: place === 1 ? "var(--g-brand)" : "var(--c-mint)", display: "grid", placeItems: "start center", paddingTop: 10 }}>
        <div style={{ width: 32, height: 32, borderRadius: "50%", background: MEDAL[place], display: "grid", placeItems: "center", boxShadow: "inset 0 0 0 2.5px rgba(255,255,255,.5),0 3px 8px rgba(0,0,0,.15)", fontSize: 15, fontWeight: 800, color: "#fff" }}>{n(place)}</div>
      </div>
    </div>
  );
}
