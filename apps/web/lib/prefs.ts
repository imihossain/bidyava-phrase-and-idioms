"use client";
/* Reminder + notification preferences. Stored on the account (Me.reminderEnabled / reminderTime / notify*) and
   mirrored to localStorage so the toggles render instantly; `sound` is device-only. */
import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { MeResponse, UpdateMeBody } from "@phrase/shared/api";
import { useMe, useUpdateMe, qk } from "@/lib/api/hooks";

export type Prefs = { reminder: boolean; reminderTime: string; notifStreak: boolean; notifMission: boolean; notifExam: boolean; sound: boolean };
const DEFAULTS: Prefs = { reminder: true, reminderTime: "20:00", notifStreak: true, notifMission: true, notifExam: false, sound: true };
const KEY = "phrase.prefs";

/** Prefs key → Me field (sound has none). */
const API_FIELD: Partial<Record<keyof Prefs, keyof UpdateMeBody & keyof MeResponse>> = {
  reminder: "reminderEnabled", reminderTime: "reminderTime", notifStreak: "notifyStreak", notifMission: "notifyMission", notifExam: "notifyExam",
};

function read(): Prefs {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return DEFAULTS; }
}

function fromMe(me: MeResponse): Partial<Prefs> {
  return { reminder: me.reminderEnabled, reminderTime: me.reminderTime, notifStreak: me.notifyStreak, notifMission: me.notifyMission, notifExam: me.notifyExam };
}

export function usePrefs() {
  const qc = useQueryClient();
  const me = useMe();
  const update = useUpdateMe();
  const [local, setLocal] = useState<Prefs>(DEFAULTS);
  useEffect(() => setLocal(read()), []);
  const p: Prefs = me.data ? { ...local, ...fromMe(me.data) } : local;
  const set = useCallback(<K extends keyof Prefs>(k: K, v: Prefs[K]) => {
    setLocal((cur) => {
      const next = { ...cur, [k]: v };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ }
      return next;
    });
    const field = API_FIELD[k];
    if (!field) return;
    // optimistic: flip the cached Me now, the PATCH response replaces it
    qc.setQueryData<MeResponse>(qk.me, (cur) => (cur ? { ...cur, [field]: v } : cur));
    update.mutate({ [field]: v } as UpdateMeBody, { onError: () => qc.invalidateQueries({ queryKey: qk.me }) });
  }, [qc, update]);
  return [p, set] as const;
}

/** "20:00" → "8:00 PM" */
export function fmtTime(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
