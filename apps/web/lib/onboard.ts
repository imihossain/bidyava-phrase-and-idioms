/** Choices made during onboarding before an account exists (applied at sign-up / on finish). */
import type { Difficulty, Track } from "@phrase/shared/api";

export type Onboard = { track: Track; level: Difficulty; dailyGoal: number; reminder: boolean };
const KEY = "phrase.onboard";
export const DEFAULT_ONBOARD: Onboard = { track: "MIXED", level: "BEGINNER", dailyGoal: 10, reminder: true };

export function readOnboard(): Onboard {
  try { return { ...DEFAULT_ONBOARD, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return DEFAULT_ONBOARD; }
}
export function writeOnboard(p: Partial<Onboard>) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...readOnboard(), ...p })); } catch { /* ignore */ }
}

/** Password rule (Better Auth min 8 + letter and number) → 0..4 strength. */
export function pwStrength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[a-zA-Z]/.test(pw) && /\d/.test(pw)) s++;
  if (pw.length >= 10) s++;
  if (/[^a-zA-Z0-9]/.test(pw) || (/[a-z]/.test(pw) && /[A-Z]/.test(pw))) s++;
  return s;
}
export const pwValid = (pw: string) => pw.length >= 8 && /[a-zA-Z]/.test(pw) && /\d/.test(pw);

/** Daily goal presets: [items, EN, BN, minutes]. */
export const GOALS: [number, string, string, number][] = [[5, "Casual", "হালকা", 3], [10, "Regular", "নিয়মিত", 6], [20, "Serious", "সিরিয়াস", 12], [30, "Intense", "জোরেশোরে", 18]];
