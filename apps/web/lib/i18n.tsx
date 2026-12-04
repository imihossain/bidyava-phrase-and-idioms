"use client";
/**
 * UI language + voice. Bangla UI by default with an EN toggle (design/src/bn.py is the source for the
 * Bangla labels). Learning content, the certificate, share captions and /v pages stay English.
 *
 *   const { t, n, say } = useI18n();
 *   t("Practice", "প্র্যাকটিস")          → label in the current UI language
 *   n(12) / n("8/10")                    → Bangla digits when the UI is Bangla
 *   say("answer.correct")                → { title, body } from @phrase/shared/copy in the user's voice
 *
 * Source of truth: me.uiLang / me.voice when signed in, otherwise localStorage, otherwise BN + MIXED.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { say as sayCopy, toBnDigits, type MessageKey, type Said, type UiLang, type Vars, type Voice } from "@phrase/shared/copy";
import type { Difficulty, PracticeLevel, Track } from "@phrase/shared/api";
import { useMe, useSession, useUpdateMe } from "./api/hooks";

const LS_LANG = "phrase.uiLang";
const LS_VOICE = "phrase.voice";

type Ctx = {
  lang: UiLang;
  voice: Voice;
  bn: boolean;
  setLang: (l: UiLang) => void;
  setVoice: (v: Voice) => void;
  t: (en: string, bn: string) => string;
  n: (v: number | string) => string;
  say: (key: MessageKey, vars?: Vars) => Said;
};

const I18n = createContext<Ctx | null>(null);

function readLs<T extends string>(k: string): T | null {
  try { return (localStorage.getItem(k) as T | null) ?? null; } catch { return null; }
}
function writeLs(k: string, v: string) {
  try { localStorage.setItem(k, v); } catch { /* private mode */ }
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const session = useSession();
  const me = useMe(!!session.data);
  const update = useUpdateMe();
  const [local, setLocal] = useState<{ lang: UiLang; voice: Voice }>({ lang: "BN", voice: "MIXED" });

  useEffect(() => {
    setLocal({ lang: readLs<UiLang>(LS_LANG) ?? "BN", voice: readLs<Voice>(LS_VOICE) ?? "MIXED" });
  }, []);

  const lang: UiLang = (session.data && me.data?.uiLang) || local.lang;
  const voice: Voice = (session.data && me.data?.voice) || local.voice;
  const userId = me.data?.id ?? "guest";

  useEffect(() => { document.documentElement.lang = lang === "BN" ? "bn" : "en"; }, [lang]);

  const setLang = useCallback((l: UiLang) => {
    writeLs(LS_LANG, l);
    setLocal((s) => ({ ...s, lang: l }));
    if (session.data) update.mutate({ uiLang: l });
  }, [session.data, update]);

  const setVoice = useCallback((v: Voice) => {
    writeLs(LS_VOICE, v);
    setLocal((s) => ({ ...s, voice: v }));
    if (session.data) update.mutate({ voice: v });
  }, [session.data, update]);

  const value = useMemo<Ctx>(() => {
    const bn = lang === "BN";
    const day = new Date().toISOString().slice(0, 10);
    return {
      lang, voice, bn, setLang, setVoice,
      t: (en, b) => (bn ? b : en),
      n: (v) => (bn ? toBnDigits(String(v)) : String(v)),
      say: (key, vars) => sayCopy(key, { lang, voice, seed: `${userId}:${day}`, vars }),
    };
  }, [lang, voice, setLang, setVoice, userId]);

  return <I18n.Provider value={value}>{children}</I18n.Provider>;
}

export function useI18n(): Ctx {
  const c = useContext(I18n);
  if (!c) throw new Error("useI18n outside I18nProvider");
  return c;
}

// ---- shared labels --------------------------------------------------------------------------
export const TRACK_LABEL: Record<Track, [string, string]> = { ENGLISH: ["English", "ইংলিশ"], BANGLA: ["Bangla", "বাংলা"], MIXED: ["Mixed", "মিক্সড"] };
export const DIFF_LABEL: Record<Difficulty, [string, string]> = { BEGINNER: ["Beginner", "নতুন"], INTERMEDIATE: ["Intermediate", "মাঝারি"], ADVANCED: ["Advanced", "দক্ষ"] };
export const LEVEL_LABEL: Record<PracticeLevel, [string, string]> = { EASY: ["Easy", "সহজ"], MEDIUM: ["Medium", "মাঝারি"], HARD: ["Hard", "কঠিন"] };
export const STATUS_LABEL: Record<string, [string, string, string]> = {
  NEW: ["New", "নতুন", "gray"], LEARNING: ["Learning", "শিখছি", "warn"], REVIEW: ["Review", "রিভিউ", "warn"], MASTERED: ["Mastered", "আয়ত্তে", "ok"],
};
export const VOICE_LABEL: Record<Voice, [string, string]> = {
  MIXED: ["Mixed (all dialects)", "মিশিয়ে (সব আঞ্চলিক)"], SHUDDHO: ["Standard", "শুদ্ধ"], DHAKAIYA: ["Dhakaiya", "ঢাকাইয়া"],
  CHATGAIYA: ["Chatgaiya", "চাটগাঁইয়া"], SYLHETI: ["Sylheti", "সিলেটি"],
};

export function useLabel() {
  const { t } = useI18n();
  return (pair: readonly [string, string] | readonly [string, string, string]) => t(pair[0], pair[1]);
}

const BN_MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "21 Nov" / "২১ নভেম্বর" in Asia/Dhaka. */
export function fmtDay(iso: string, bn: boolean, withYear = false) {
  const d = new Date(iso);
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(d);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const [y, m, dd] = [get("year"), get("month"), get("day")];
  const s = bn ? `${dd} ${BN_MONTHS[m - 1]}${withYear ? ` ${y}` : ""}` : `${dd} ${EN_MONTHS[m - 1]}${withYear ? ` ${y}` : ""}`;
  return bn ? toBnDigits(s) : s;
}

export const mmss = (sec: number) => `${Math.floor(Math.max(0, sec) / 60)}:${String(Math.max(0, sec) % 60).padStart(2, "0")}`;
