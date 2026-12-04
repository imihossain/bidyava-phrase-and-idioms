/**
 * App state: auth (bearer token), local prefs (UI language, voice, onboarding draft) and the
 * i18n helpers every screen uses: t(en, bn), n(number) and say(key, vars) in the user's voice.
 */
import { say as sayRaw, toBnDigits, type MessageKey, type Said, type Vars, type Voice } from "@phrase/shared/copy";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api, restoreMockSession, setToken, setUnauthorizedHandler, USE_MOCKS } from "./api";
import type { AuthUser, Difficulty, Lang, PracticeLevel, Track } from "./api/types";
import { KEYS, storage } from "./storage";

export interface Prefs {
  uiLang: Lang;
  voice: Voice;
  /** onboarding slides seen */
  introSeen: boolean;
  /** picked before sign-up, sent with it */
  track: Track;
  level: Difficulty;
  dailyGoal: number;
  reminder: boolean;
  missionAlerts: boolean;
  practiceLevel: PracticeLevel;
}
const DEFAULT_PREFS: Prefs = {
  uiLang: "BN",
  voice: "MIXED",
  introSeen: false,
  track: "MIXED",
  level: "INTERMEDIATE",
  dailyGoal: 10,
  reminder: true,
  missionAlerts: true,
  practiceLevel: "MEDIUM",
};

type Status = "loading" | "signedOut" | "signedIn";

interface AppCtx {
  status: Status;
  user: AuthUser | null;
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** DELETE /me, then the signed-out state */
  deleteAccount: () => Promise<void>;
}

const Ctx = createContext<AppCtx | null>(null);

const demoRequested = () => typeof window !== "undefined" && typeof window.location?.search === "string" && /[?&]demo=1/.test(window.location.search);

export function AppProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [prefs, setPrefsState] = useState<Prefs>(DEFAULT_PREFS);
  const prefsRef = useRef(prefs);
  const statusRef = useRef<Status>("loading");
  statusRef.current = status;

  const storePrefs = useCallback((p: Partial<Prefs>) => {
    const next = { ...prefsRef.current, ...p };
    prefsRef.current = next;
    setPrefsState(next);
    void storage.set(KEYS.prefs, JSON.stringify(next));
  }, []);

  /** Local prefs; the reminder toggles also live on the account (Me.reminderEnabled / notifyMission). */
  const setPrefs = useCallback(
    (p: Partial<Prefs>) => {
      storePrefs(p);
      if (statusRef.current !== "signedIn") return;
      const body: { reminderEnabled?: boolean; notifyMission?: boolean } = {};
      if (p.reminder !== undefined) body.reminderEnabled = p.reminder;
      if (p.missionAlerts !== undefined) body.notifyMission = p.missionAlerts;
      if (Object.keys(body).length) void api.updateMe(body).then((m) => qc.setQueryData(["me"], m)).catch(() => undefined);
    },
    [storePrefs, qc],
  );

  /** After sign-in / restore: the account is the source of truth for language, voice and reminders. */
  const syncFromMe = useCallback(() => {
    api
      .getMe()
      .then((m) => storePrefs({ uiLang: m.uiLang, voice: m.voice, reminder: m.reminderEnabled, missionAlerts: m.notifyMission, track: m.track, level: m.level, dailyGoal: m.dailyGoal, practiceLevel: m.practiceLevel }))
      .catch(() => undefined);
  }, [storePrefs]);

  const finishAuth = useCallback(
    async (token: string, u: AuthUser) => {
      setToken(token);
      await storage.set(KEYS.token, token);
      qc.clear();
      setUser(u);
      setStatus("signedIn");
      syncFromMe();
    },
    [qc, syncFromMe],
  );

  const signOut = useCallback(async () => {
    await api.signOut().catch(() => undefined);
    setToken(null);
    await storage.set(KEYS.token, null);
    qc.clear();
    setUser(null);
    setStatus("signedOut");
  }, [qc]);

  // restore session on launch
  useEffect(() => {
    let alive = true;
    (async () => {
      const raw = await storage.get(KEYS.prefs);
      if (raw) {
        try {
          const p = { ...DEFAULT_PREFS, ...JSON.parse(raw) };
          prefsRef.current = p;
          if (alive) setPrefsState(p);
        } catch {}
      }
      const token = await storage.get(KEYS.token);
      if (!token && USE_MOCKS && demoRequested()) {
        // mock-only shortcut for screenshots / demos: ?demo=1 signs in as the seed account
        const r = await api.signIn({ email: "demo@phraseidioms.app", password: "demo12345" });
        if (alive) await finishAuth(r.token, r.user);
        return;
      }
      if (!token) return alive && setStatus("signedOut");
      if (USE_MOCKS && !restoreMockSession(token)) {
        await storage.set(KEYS.token, null);
        return alive && setStatus("signedOut");
      }
      setToken(token);
      try {
        const s = await api.getSession();
        if (!alive) return;
        if (s) {
          setUser(s.user);
          setStatus("signedIn");
          syncFromMe();
        } else setStatus("signedOut");
      } catch {
        // offline at launch: keep the stored session, screens show the offline state
        if (alive) setStatus("signedIn");
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => void signOut());
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  const value = useMemo<AppCtx>(
    () => ({
      status,
      user,
      prefs,
      setPrefs,
      signOut,
      async deleteAccount() {
        await api.deleteMe();
        setToken(null);
        await storage.set(KEYS.token, null);
        qc.clear();
        setUser(null);
        setStatus("signedOut");
      },
      async signIn(email, password) {
        const r = await api.signIn({ email: email.trim(), password });
        await finishAuth(r.token, r.user);
      },
      async signUp(name, email, password) {
        const p = prefsRef.current;
        const r = await api.signUp({
          name: name.trim(),
          email: email.trim(),
          password,
          track: p.track,
          level: p.level,
          dailyGoal: p.dailyGoal,
          uiLang: p.uiLang,
          voice: p.voice,
          reminderEnabled: p.reminder,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Dhaka",
        });
        await finishAuth(r.token, r.user);
      },
    }),
    [status, user, prefs, setPrefs, signOut, finishAuth, qc],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp outside AppProvider");
  return c;
}

/** null outside AppProvider (error screens rendered above the providers) */
export const useOptionalApp = (): AppCtx | null => useContext(Ctx);

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

/** say() that never throws: an unknown key (e.g. a new API messageKey) falls back to error.generic. */
export function saySafe(key: MessageKey, opts: { lang: Lang; voice: Voice; seed?: string; vars?: Vars }): Said {
  let r: Said;
  try {
    r = sayRaw(key, opts);
  } catch {
    r = sayRaw("error.generic", { ...opts, vars: undefined });
  }
  if (opts.lang !== "BN") return r;
  // Bangla digits everywhere, even where the device's Intl gives Latin ones (Hermes on Android)
  return { ...r, title: toBnDigits(r.title ?? ""), body: r.body ? toBnDigits(r.body) : r.body };
}

/** t(en, bn) picks the UI language; n() shows Bangla digits in BN; say() is the user's voice. */
export function useT() {
  const app = useOptionalApp();
  const lang: Lang = app?.prefs.uiLang === "EN" ? "EN" : "BN";
  const voice = app?.prefs.voice ?? "MIXED";
  const seed = `${app?.user?.id ?? "guest"}:${today()}`;
  return useMemo(() => {
    const bn = lang === "BN";
    const t = (en: string, bnText: string) => (bn ? bnText : en);
    /** number → its digits in the UI language; null / NaN → 0 (never "NaN" or "undefined" on screen) */
    const n = (x: number | string | null | undefined) => {
      const s = x == null || (typeof x === "number" && !Number.isFinite(x)) ? "0" : String(x);
      return bn ? toBnDigits(s) : s;
    };
    const say = (key: MessageKey, vars?: Vars): Said => saySafe(key, { lang, voice, seed, vars });
    /** localized title with a fallback to the other language, never undefined */
    const pick = <O extends { titleEn?: string | null; titleBn?: string | null }>(o: O | null | undefined) =>
      (bn ? o?.titleBn || o?.titleEn : o?.titleEn || o?.titleBn) ?? "";
    const name = <O extends { nameEn?: string | null; nameBn?: string | null }>(o: O | null | undefined) => (bn ? o?.nameBn || o?.nameEn : o?.nameEn || o?.nameBn) ?? "";
    return { lang, bn, voice, t, n, say, pick, name };
  }, [lang, voice, seed]);
}
