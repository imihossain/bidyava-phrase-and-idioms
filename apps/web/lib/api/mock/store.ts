/**
 * Mutable mock state (one fake learner). Persisted to localStorage in the browser so a reload keeps
 * bookmarks, sessions and exam attempts; on the server a fresh copy is built per process.
 */
import type {
  Difficulty, Lang, MasteryStatus, MatchPair, PracticeLevel, PracticeMode, QuestionType, Role, Track, Voice,
} from "../types";
import { ITEMS, MISSIONS, missionTasks } from "./data";

export type Prog = {
  status: MasteryStatus; bookmarked: boolean; dueAt: string | null; intervalDays: number; ease: number;
  repetitions: number; correct: number; wrong: number; lastReviewedAt: string | null;
};

export type QKey = { correctOptionId: string | null; correctAnswer: string | null; correctMatches: MatchPair[] | null; itemId: string | null; explanation: string | null };

export type StoredQuestion = {
  pub: {
    id: string; type: QuestionType; lang: Lang; instructionEn: string; instructionBn: string; prompt: string;
    options: { id: string; text: string }[]; match: { left: { id: string; text: string }[]; right: { id: string; text: string }[] } | null;
    hint: string | null; marks?: number;
  };
  key: QKey; difficulty: Difficulty; itemIds: string[]; flash: boolean;
};

export type MockSession = {
  id: string; mode: PracticeMode; track: Track; level: PracticeLevel | null; userMissionTaskId: string | null;
  startedAt: string; questions: StoredQuestion[];
  answers: Record<string, { isCorrect: boolean; xp: number; itemIds: string[] }>;
  finished: boolean; masteredBefore: string[];
};

export type MockAttempt = {
  id: string; examId: string; startedAt: string; expiresAt: string; submittedAt: string | null;
  status: "IN_PROGRESS" | "SUBMITTED" | "EXPIRED"; attemptNumber: number; questions: StoredQuestion[];
  answers: Record<string, { selectedOptionId?: string | null; answerText?: string | null; matches?: MatchPair[] }>;
  score: number; xpEarned: number;
};

export type MockDay = { dayNumber: number; status: "LOCKED" | "AVAILABLE" | "COMPLETED" | "MISSED"; completedAt: string | null; tasks: { id: string; progress: number; completedAt: string | null }[] };
export type MockUserMission = {
  id: string; missionId: string; status: "ACTIVE" | "COMPLETED" | "FAILED" | "ABANDONED"; startedOn: string; startedAt: string;
  completedAt: string | null; missedDays: number; days: MockDay[]; certificateId: string | null; touchedAt: string;
};

export type MockCert = {
  id: string; code: string; holderName: string; missionId: string; userMissionId: string; track: Track;
  items: number; accuracy: number; daysDone: number; daysTotal: number; finalScore: number | null; finalTotal: number | null;
  difficulty: Difficulty; isPublic: boolean; views: number; revokedAt: string | null; revokeReason: string | null; issuedAt: string; shareCount: number;
};

export type State = {
  v: 3;
  session: { id: string; name: string | null; email: string; role: Role; image: string | null } | null;
  me: {
    id: string; name: string; email: string; role: Role; image: string | null; track: Track; level: Difficulty; practiceLevel: PracticeLevel;
    dailyGoal: number; uiLang: Lang; voice: Voice; timezone: string; onboarded: boolean; xp: number; createdAt: string;
    reminderEnabled?: boolean; reminderTime?: string; notifyStreak?: boolean; notifyMission?: boolean; notifyExam?: boolean;
  };
  streak: { current: number; longest: number; lastActiveOn: string | null };
  goal: { date: string; answered: number; correct: number; xpToday: number };
  heat: Record<string, { xp: number; questions: number }>;
  progress: Record<string, Prog>;
  sessions: Record<string, MockSession>;
  attempts: Record<string, MockAttempt>;
  missions: Record<string, MockUserMission>;
  certs: Record<string, MockCert>;
  seenBadges: boolean;
  seq: number;
};

const KEY = "phrase.mock.v3";
export const TZ = "Asia/Dhaka";
export const today = (d = new Date()) => d.toLocaleDateString("en-CA", { timeZone: TZ });
export const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
/** 00:00 Asia/Dhaka (UTC+6) of a local date, as ISO */
export const dayStartIso = (day: string) => new Date(`${day}T00:00:00+06:00`).toISOString();
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

export function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
export function rng(seed: string) {
  let a = hash(seed) || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle<T>(arr: T[], r: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function seedState(): State {
  const t = today();
  const now = Date.now();
  const progress: Record<string, Prog> = {};
  const statuses: MasteryStatus[] = ["MASTERED", "REVIEW", "LEARNING", "REVIEW", "LEARNING", "MASTERED", "REVIEW", "LEARNING"];
  // 14 due items (dueAt in the past), the rest scheduled ahead.
  const touched = ITEMS.filter((_, i) => i % 3 !== 2).slice(0, 34);
  touched.forEach((it, i) => {
    const due = i < 14;
    const status = statuses[i % statuses.length];
    const interval = status === "MASTERED" ? 24 : status === "REVIEW" ? 6 : 1;
    progress[it.id] = {
      status, bookmarked: ["over-the-moon", "bite-the-bullet", "chokher-bali", "dumurer-ful", "spill-the-beans"].includes(it.slug),
      dueAt: new Date(due ? now - (i + 1) * 3_600_000 : now + (i + 1) * 86_400_000).toISOString(),
      intervalDays: interval, ease: 2.5, repetitions: status === "MASTERED" ? 5 : 2, correct: 4 + (i % 5), wrong: i % 3,
      lastReviewedAt: new Date(now - (interval + 1) * 86_400_000).toISOString(),
    };
  });
  for (const slug of ["over-the-moon", "chokher-bali"]) {
    const it = ITEMS.find((x) => x.slug === slug)!;
    progress[it.id] = { ...(progress[it.id] ?? { status: "LEARNING", dueAt: null, intervalDays: 1, ease: 2.5, repetitions: 1, correct: 1, wrong: 0, lastReviewedAt: null }), bookmarked: true };
  }

  // heatmap: last 105 days
  const heat: State["heat"] = {};
  const r = rng("heat");
  for (let i = 104; i >= 1; i--) {
    const d = addDays(t, -i);
    const active = i <= 12 || r() > 0.38;
    if (active) { const q = Math.round(4 + r() * 22); heat[d] = { questions: q, xp: q * 2 }; }
  }
  heat[t] = { questions: 7, xp: 14 };

  // Missions: active 7-Day English Starter on day 4 (2 of 3 tasks done), plus a completed run with a certificate.
  const en7 = MISSIONS[0];
  const start = addDays(t, -3);
  const days: MockDay[] = Array.from({ length: en7.durationDays }, (_, i) => {
    const n = i + 1;
    const tasks = missionTasks(en7, n).map((tk, j) => ({ id: `umt-a-${n}-${j}`, progress: 0, completedAt: null as string | null }));
    if (n < 4) {
      tasks.forEach((tk, j) => { tk.progress = missionTasks(en7, n)[j].targetCount; tk.completedAt = dayStartIso(addDays(start, i)); });
      return { dayNumber: n, status: "COMPLETED" as const, completedAt: new Date(Date.parse(dayStartIso(addDays(start, i))) + 15 * 3_600_000).toISOString(), tasks };
    }
    if (n === 4) {
      tasks[0].progress = 10; tasks[0].completedAt = new Date(now - 3_600_000).toISOString();
      tasks[1].progress = 10; tasks[1].completedAt = new Date(now - 1_800_000).toISOString();
      tasks[2].progress = 2;
      return { dayNumber: n, status: "AVAILABLE" as const, completedAt: null, tasks };
    }
    return { dayNumber: n, status: "LOCKED" as const, completedAt: null, tasks };
  });
  const active: MockUserMission = {
    id: "um-en7-2", missionId: en7.id, status: "ACTIVE", startedOn: start, startedAt: dayStartIso(start), completedAt: null,
    missedDays: 0, days, certificateId: null, touchedAt: new Date(now - 1_800_000).toISOString(),
  };
  const doneStart = "2026-11-27";
  const done: MockUserMission = {
    id: "um-en7-1", missionId: en7.id, status: "COMPLETED", startedOn: doneStart, startedAt: dayStartIso(doneStart),
    completedAt: "2026-12-03T14:20:00.000Z", missedDays: 0, certificateId: "cert-1",
    days: Array.from({ length: 7 }, (_, i) => ({
      dayNumber: i + 1, status: "COMPLETED" as const, completedAt: new Date(Date.parse(dayStartIso(addDays(doneStart, i))) + 14 * 3_600_000).toISOString(),
      tasks: missionTasks(en7, i + 1).map((tk, j) => ({ id: `umt-b-${i + 1}-${j}`, progress: tk.targetCount, completedAt: dayStartIso(addDays(doneStart, i)) })),
    })),
    touchedAt: "2026-12-03T14:20:00.000Z",
  };

  const certs: Record<string, MockCert> = {
    "cert-1": {
      id: "cert-1", code: "PI-7K2X-91", holderName: "Rahim Uddin", missionId: en7.id, userMissionId: done.id, track: "ENGLISH",
      items: 70, accuracy: 92, daysDone: 7, daysTotal: 7, finalScore: 46, finalTotal: 50, difficulty: "INTERMEDIATE",
      isPublic: true, views: 38, revokedAt: null, revokeReason: null, issuedAt: "2026-12-03T14:20:00.000Z", shareCount: 2,
    },
  };

  return {
    v: 3,
    session: { id: "u-rahim", name: "Rahim Uddin", email: "demo@phraseidioms.app", role: "ADMIN", image: null },
    me: {
      id: "u-rahim", name: "Rahim Uddin", email: "demo@phraseidioms.app", role: "ADMIN", image: null, track: "ENGLISH", level: "INTERMEDIATE",
      practiceLevel: "MEDIUM", dailyGoal: 10, uiLang: "BN", voice: "MIXED", timezone: TZ, onboarded: true, xp: 1840,
      createdAt: "2026-11-02T08:30:00.000Z",
    },
    streak: { current: 12, longest: 18, lastActiveOn: addDays(t, -1) },
    goal: { date: t, answered: 7, correct: 6, xpToday: 14 },
    heat, progress, sessions: {}, attempts: {}, missions: { [active.id]: active, [done.id]: done }, certs,
    seenBadges: false, seq: 100,
  };
}

let S: State | null = null;

export function st(): State {
  if (S) return rollDay(S);
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) { const parsed = JSON.parse(raw) as State; if (parsed.v === 3) S = parsed; }
    } catch { /* ignore */ }
  }
  if (!S) S = seedState();
  return rollDay(S);
}

/** New local day → reset the daily goal; a gap of more than one day breaks the streak. */
function rollDay(s: State): State {
  const t = today();
  if (s.goal.date !== t) {
    s.goal = { date: t, answered: 0, correct: 0, xpToday: 0 };
    if (s.streak.lastActiveOn && daysBetween(s.streak.lastActiveOn, t) > 1) s.streak.current = 0;
  }
  return s;
}

export function save() {
  if (typeof window === "undefined" || !S) return;
  try { window.localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* quota / private mode */ }
}

export function resetMock() {
  S = seedState();
  save();
}

export const nextId = (p: string) => `${p}-${(st().seq++).toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
