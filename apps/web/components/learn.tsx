"use client";
/* Library building blocks shared by Home, Learn, item list/detail and practice. */
import Link from "next/link";
import type { ItemSummary, Lang } from "@phrase/shared/api";
import { Icon, type IconName, type SymColor } from "./icon";
import { TrackTag } from "./kit";
import { STATUS_LABEL, useI18n } from "@/lib/i18n";
import { useBookmark } from "@/lib/api/hooks";

const COLORS: SymColor[] = ["orange", "blue", "purple", "pink", "brand", "indigo", "teal", "red"];
const BY_SLUG: Record<string, SymColor> = { easy: "brand", medium: "orange", hard: "purple" };
export const catColor = (slug: string, i = 0): SymColor => BY_SLUG[slug] ?? COLORS[i % COLORS.length];
const ICONS = new Set(["sprout", "gauge", "trophy", "smile", "briefcase", "clock", "utensils", "paw", "cap", "heart", "sun", "star", "book", "globe", "users", "chat", "flame", "mountain"]);
export const catIcon = (icon: string | null): IconName => (icon && ICONS.has(icon) ? (icon as IconName) : "book");
export const CAT_DESC: Record<string, [string, string]> = {
  easy: ["Everyday idioms & basic phrases", "রোজকার সহজ ইডিয়ম ও বাগধারা"],
  medium: ["Common exam & conversation picks", "পরীক্ষা ও কথাবার্তায় প্রচলিত"],
  hard: ["Tricky, literary & BCS-level", "বিসিএস ও উচ্চস্তরের কঠিন বাগধারা"],
};

const isBn = (s: string) => /[ঀ-৿]/.test(s);
export const bnCls = (s: string) => (isBn(s) ? " bn" : "");

/** Plays item audio, or reads it with the browser's speech engine when there is no recording. */
export function speak(text: string, lang: Lang, audioUrl?: string | null) {
  if (audioUrl) { void new Audio(audioUrl).play().catch(() => {}); return; }
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === "BN" ? "bn-BD" : "en-GB";
  u.rate = 0.92;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

export function SpeakBtn({ text, lang, audioUrl, solid, tint = "var(--brand)" }: { text: string; lang: Lang; audioUrl?: string | null; solid?: boolean; tint?: string }) {
  const { t } = useI18n();
  return (
    <button type="button" className="iconbtn" aria-label={t("Play audio", "উচ্চারণ শোনো")} onClick={(e) => { e.preventDefault(); e.stopPropagation(); speak(text, lang, audioUrl); }}
      style={solid ? { background: "var(--brand)", color: "#fff", boxShadow: "0 6px 16px rgba(11,138,111,.3)" } : { background: "var(--brand-50)", color: tint, boxShadow: "none" }}>
      <Icon name="volume" size={18} />
    </button>
  );
}

export function StatusTag({ status }: { status: string | null | undefined }) {
  const { t } = useI18n();
  const s = STATUS_LABEL[status ?? "NEW"] ?? STATUS_LABEL.NEW;
  return <span className={`tag ${s[2]}`}>{t(s[0], s[1])}</span>;
}

export function BookmarkBtn({ id, on, size = 20 }: { id: string; on: boolean; size?: number }) {
  const { t } = useI18n();
  const m = useBookmark();
  const v = m.isPending ? !on : on;
  return (
    <button type="button" aria-pressed={v} aria-label={v ? t("Remove bookmark", "সেভ থেকে সরাও") : t("Save", "সেভ করো")}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); m.mutate({ id, bookmarked: !on }); }}
      style={{ color: v ? "var(--brand)" : "#C7C7CC", padding: 4, display: "grid", placeItems: "center" }}>
      <Icon name="bookmark" size={size} fill={v ? "var(--brand)" : "none"} />
    </button>
  );
}

/** Row in the item list (design 11). */
export function ItemRow({ it }: { it: ItemSummary }) {
  const { bn } = useI18n();
  const meaning = it.lang === "EN" ? (bn ? it.meaningBn : it.meaningEn) : it.meaningEn;
  return (
    <Link href={`/learn/${it.slug}`} className="li tap" style={{ cursor: "pointer" }}>
      <div className="grow col g4" style={{ minWidth: 0 }}>
        <div className="row g8"><span className={`h3 clamp1${bnCls(it.text)}`}>{it.text}</span><TrackTag k={it.lang} /></div>
        <div className={`cap clamp1${bnCls(meaning)}`}>{meaning}</div>
      </div>
      <StatusTag status={it.progress?.status} />
      <BookmarkBtn id={it.id} on={!!it.progress?.bookmarked} />
    </Link>
  );
}
