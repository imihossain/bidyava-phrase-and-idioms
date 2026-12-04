/**
 * Dates without Intl: Hermes on Android can give English month names or Latin digits for "bn-BD",
 * so Bangla dates are built by hand (Bangla month names + ০-৯).
 */
import { toBnDigits } from "@phrase/shared/copy";

const MONTH_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTH_BN = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];

/** "4 December" / "৪ ডিসেম্বর"; parts: d = day, m = month, y = year; short = 3-letter English month */
export function fmtDate(iso: string | null | undefined, bn: boolean, parts: { d?: boolean; m?: boolean; y?: boolean; short?: boolean } = { d: true, m: true }): string {
  const t = iso ? new Date(iso) : null;
  if (!t || Number.isNaN(t.getTime())) return "—";
  const month = bn ? MONTH_BN[t.getMonth()] : parts.short ? MONTH_EN[t.getMonth()].slice(0, 3) : MONTH_EN[t.getMonth()];
  const out = [parts.d ? String(t.getDate()) : null, parts.m !== false ? month : null, parts.y ? String(t.getFullYear()) : null].filter(Boolean).join(" ");
  return bn ? toBnDigits(out) : out;
}

/** 1234 → "1,234" (digits converted by the caller's n()) */
export const grouped = (x: number | null | undefined) => (Number.isFinite(Number(x)) ? Math.round(Number(x)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") : "0");
