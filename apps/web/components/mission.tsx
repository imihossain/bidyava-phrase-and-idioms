"use client";
/* Missions + certificate helpers shared by 28–32, 35, profile and the verify page. */
import Link from "next/link";
import type { CertificateResponse, CertificateStats, MissionSummary, TaskType, Track, UserTask } from "@phrase/shared/api";
import { Icon, Sym, type SymColor } from "./icon";
import type { IconName } from "./icon-paths";
import { TrackTag } from "./kit";
import { bnCls } from "./learn";
import type { CertView } from "./cert/certificate";
import { useI18n } from "@/lib/i18n";

export const TRACK_LOOK: Record<Track, { pastel: string; sym: SymColor; icon: IconName }> = {
  BANGLA: { pastel: "mint", sym: "brand", icon: "book" },
  MIXED: { pastel: "lav", sym: "purple", icon: "swap" },
  ENGLISH: { pastel: "sky", sym: "blue", icon: "target" },
};

/** 1.2k style counts. */
export const kfmt = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1).replace(/\.0$/, "")}k` : String(v));

export function MissionCard({ m }: { m: MissionSummary }) {
  const { t, n } = useI18n();
  const look = TRACK_LOOK[m.track];
  const title = t(m.titleEn, m.titleBn);
  const unit = m.track === "BANGLA" ? t("bagdhara", "বাগধারা") : m.track === "MIXED" ? t("pairs", "জোড়া") : t("idioms", "ইডিয়ম");
  const run = m.myRun?.status === "ACTIVE" ? m.myRun : null;
  return (
    <Link href={`/missions/${m.slug}`} className={`card ${look.pastel} row g12 cardlink`}>
      <Sym name={look.icon} color={look.sym} size={56} />
      <div className="grow col g4" style={{ minWidth: 0 }}>
        <div className="row g6 wrap">
          <TrackTag k={m.track} />
          <span className="tag" style={{ background: "#fff", color: "var(--ink-2)" }}>{t(`${m.durationDays} days`, `${n(m.durationDays)} দিন`)}</span>
          {run && <span className="tag ok">{t(`Day ${run.currentDay}`, `দিন ${n(run.currentDay)}`)}</span>}
        </div>
        <div className={`h3${bnCls(title)}`}>{title}</div>
        <div className="cap">{t(`${m.itemCount} ${unit} · ${kfmt(m.joinedCount)} joined`, `${n(m.itemCount)} ${unit} · ${n(kfmt(m.joinedCount))} জন যোগ দিয়েছে`)}</div>
      </div>
      <Icon name="right" size={18} color="var(--ink-3)" />
    </Link>
  );
}

const TASK_LOOK: Record<TaskType, { icon: IconName; color: SymColor }> = {
  LEARN_ITEMS: { icon: "book", color: "blue" },
  REVIEW: { icon: "rotate", color: "orange" },
  PRACTICE: { icon: "zap", color: "brand" },
  QUIZ: { icon: "zap", color: "brand" },
  EXAM: { icon: "clipboard", color: "purple" },
};
export const taskLook = (type: TaskType) => TASK_LOOK[type];

/** Where "Start" takes a mission task. */
export function taskHref(task: UserTask): string {
  if (task.type === "EXAM" && task.examSlug) return `/exams/${task.examSlug}`;
  const p = task.practice;
  if (!p) return "/practice";
  const q = new URLSearchParams({ mode: p.mode, track: p.track, count: String(p.count), userMissionTaskId: p.userMissionTaskId, start: "1" });
  return `/practice?${q}`;
}

/** English-only certificate fields (the certificate is always English). */
const TRACK_EN: Record<Track, [string, string]> = { ENGLISH: ["English track", "English idioms"], BANGLA: ["Bangla track", "Bangla idioms"], MIXED: ["Mixed track", "idiom pairs"] };
const DIFF_EN: Record<string, string> = { BEGINNER: "Beginner", INTERMEDIATE: "Intermediate", ADVANCED: "Advanced" };

export function certDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export function toCertView(c: { holderName: string; missionTitle: string; track: Track; stats: CertificateStats; issuedAt: string; code: string; verifyUrl: string }): CertView {
  const [tr, unit] = TRACK_EN[c.track];
  return {
    name: c.holderName,
    mission: c.missionTitle,
    track: c.stats.difficulty ? `${tr} · ${DIFF_EN[c.stats.difficulty]}` : tr,
    items: String(c.stats.items),
    unit,
    accuracy: String(c.stats.accuracy),
    days: `${c.stats.daysDone}/${c.stats.daysTotal}`,
    date: certDate(c.issuedAt),
    code: c.code,
    url: c.verifyUrl.replace(/^https?:\/\//, ""),
  };
}
export const certViewOf = (c: CertificateResponse) => toCertView(c);
