"use client";
/* Shared practice bits: level copy (13b), level art, session top bar. */
import type { PracticeLevel } from "@phrase/shared/api";
import { Art, LvlChip, Progress } from "./art";
import { BackBtn } from "./kit";
import { Icon } from "./icon";
import { LEVEL_LABEL, useI18n } from "@/lib/i18n";

export const LEVELS: { id: PracticeLevel; en: string; bn: string; shortEn: string; shortBn: string; xp: number }[] = [
  { id: "AUTO", en: "Starts Medium · upgrades on 2 right, downgrades on wrong", bn: "মাঝারি থেকে শুরু · পরপর ২টা সঠিক হলে কঠিন, ভুল হলে সহজ", shortEn: "adapts to your answers", shortBn: "উত্তর অনুযায়ী লেভেল বদলায়", xp: 2 },
  { id: "EASY", en: "Starter idioms · 3 options · Bangla hint always on", bn: "শুরুর ইডিয়ম · ৩টা অপশন · বাংলা ইঙ্গিত সাথে থাকে", shortEn: "3 options · hint always on", shortBn: "৩টা অপশন · ইঙ্গিত সবসময়", xp: 1 },
  { id: "MEDIUM", en: "Familiar + new mixed · 4 options · hint after a miss", bn: "চেনা + নতুন মিলিয়ে · ৪টা অপশন · ভুল হলে ইঙ্গিত", shortEn: "4 options · hint after a miss", shortBn: "৪টা অপশন · ভুল হলে ইঙ্গিত", xp: 2 },
  { id: "HARD", en: "Hard idioms · close options · no hints · 20 seconds", bn: "কঠিন ইডিয়ম · কাছাকাছি অপশন · ইঙ্গিত নেই · ২০ সেকেন্ড", shortEn: "close options · no hints · 20s", shortBn: "ইঙ্গিত নেই · ২০ সেকেন্ড", xp: 3 },
];

export const LEVEL_ART = { EASY: "levelEasy", MEDIUM: "levelMedium", HARD: "levelHard", AUTO: "levelMedium" } as const;
export const GAUGE_ART = { EASY: "gaugeEasy", MEDIUM: "gaugeMedium", HARD: "gaugeHard", AUTO: "gaugeMedium" } as const;

export function LevelChip({ level }: { level: PracticeLevel | null }) {
  const { t } = useI18n();
  if (!level) return null;
  return <LvlChip level={level} label={t(...LEVEL_LABEL[level])} />;
}

export function LevelArt({ level, size = 32 }: { level: PracticeLevel; size?: number }) {
  return <Art name={LEVEL_ART[level]} size={size} />;
}

/** 14–19 top bar: close, progress, combo flame, n/total, optional timer. */
export function SessionTop({ n, total, combo, timer, onClose }: { n: number; total: number; combo?: number; timer?: number | null; onClose?: () => void }) {
  const { t, n: num } = useI18n();
  return (
    <div className="topbar">
      {onClose ? (
        <button type="button" className="iconbtn flat" aria-label={t("Close", "বন্ধ করো")} onClick={onClose}><Icon name="x" size={24} sw={2.4} /></button>
      ) : <BackBtn icon="x" flat href="/practice" />}
      <div className="grow"><Progress pct={(n / Math.max(1, total)) * 100} /></div>
      {timer != null && (
        <span className="pill" role="timer" aria-label={t(`${timer} seconds left`, `${num(timer)} সেকেন্ড বাকি`)}
          style={{ height: 30, background: timer <= 5 ? "var(--bad-50)" : "var(--surface)", color: timer <= 5 ? "var(--bad-ink)" : "var(--ink)", fontVariantNumeric: "tabular-nums" }}>
          {num(`0:${String(timer).padStart(2, "0")}`)}
        </span>
      )}
      {combo && combo >= 2 ? <span className="pill fire" style={{ height: 30 }}><Art name="flame" size={17} /> x{num(combo)}</span> : null}
      <span className="cap" style={{ fontWeight: 700 }}>{num(n)}/{num(total)}</span>
    </div>
  );
}
