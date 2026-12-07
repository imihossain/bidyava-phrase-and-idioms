/**
 * In-memory mock of the whole API (EXPO_PUBLIC_USE_MOCKS=1). Behaves like the real server:
 * practice levels (§6.1), SM-2-ish review, XP/level, streak + daily goal, missions with day unlocks,
 * exams with a server-side timer, certificates + share links.
 * Demo account: demo@phraseidioms.app / demo12345 (any other email signs up a fresh learner).
 */
import { ogText, shareCaption, shareLinks, shareTones, verifyUrl } from "@phrase/shared/share";
import type { Api } from "./client";
import { ApiError } from "./errors";
import { BADGES, CATEGORIES, EXAMS, ITEMS, MISSIONS, PEOPLE, type MockItem, type MockMission } from "./mock-data";
import type * as T from "./types";

// ---------------------------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------------------------

const DAY_MS = 86_400_000;
const wait = (ms = 220) => new Promise((r) => setTimeout(r, ms + Math.random() * 120));
const iso = (d: Date | number) => new Date(d).toISOString();
const ymd = (d: Date | number) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
const startOfDay = (d: Date | number) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
let uid = 1000;
const nextId = (p: string) => `${p}_${(uid++).toString(36)}`;

function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}
function shuffle<T>(arr: T[], rand: () => number = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const levelFromXp = (xp: number) => Math.floor(Math.sqrt(xp / 100)) + 1;
function xpLevel(xp: number): T.XpLevel {
  const level = levelFromXp(xp);
  const levelStartXp = (level - 1) ** 2 * 100;
  const nextLevelXp = level ** 2 * 100;
  return { xp, level, levelStartXp, nextLevelXp, progress: (xp - levelStartXp) / (nextLevelXp - levelStartXp) };
}
function notFound(what = "Not found"): never {
  throw new ApiError({ status: 404, code: "NOT_FOUND", message: what, messageKey: "error.not_found" });
}
function unauthorized(): never {
  throw new ApiError({ status: 401, code: "UNAUTHORIZED", message: "Sign in first", messageKey: "error.session_expired" });
}

const itemBySlug = new Map(ITEMS.map((i) => [i.slug, i]));
const itemById = new Map(ITEMS.map((i) => [i.id, i]));
const catBySlug = new Map(CATEGORIES.map((c) => [c.slug, c]));
const TRACK_LANGS: Record<T.Track, T.Lang[]> = { ENGLISH: ["EN"], BANGLA: ["BN"], MIXED: ["EN", "BN"] };
const DIFF_ORDER: T.Difficulty[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];

type ConcreteLevel = "EASY" | "MEDIUM" | "HARD";

const LEVELS: Record<ConcreteLevel, { options: number; hint: T.HintPolicy; timer: number | null; xp: number; diffs: T.Difficulty[] }> = {
  EASY: { options: 3, hint: "ALWAYS", timer: null, xp: 1, diffs: ["BEGINNER"] },
  MEDIUM: { options: 4, hint: "AFTER_WRONG", timer: null, xp: 2, diffs: ["BEGINNER", "INTERMEDIATE"] },
  HARD: { options: 4, hint: "NEVER", timer: 20, xp: 3, diffs: ["INTERMEDIATE", "ADVANCED"] },
};

const LEVEL_ORDER: readonly ConcreteLevel[] = ["EASY", "MEDIUM", "HARD"];
function computeAdaptiveLevel(answers: readonly boolean[]): ConcreteLevel {
  let lv: ConcreteLevel = "MEDIUM";
  let streak = 0;
  for (const ok of answers) {
    if (ok) {
      streak += 1;
      if (streak >= 2) {
        lv = LEVEL_ORDER[Math.min(LEVEL_ORDER.length - 1, LEVEL_ORDER.indexOf(lv) + 1)];
        streak = 0;
      }
    } else {
      streak = 0;
      lv = LEVEL_ORDER[Math.max(0, LEVEL_ORDER.indexOf(lv) - 1)];
    }
  }
  return lv;
}

// ---------------------------------------------------------------------------------------------
// state
// ---------------------------------------------------------------------------------------------

interface Prog {
  status: T.MasteryStatus;
  bookmarked: boolean;
  dueAt: number | null;
  intervalDays: number;
  ease: number;
  repetitions: number;
  correct: number;
  wrong: number;
  lastReviewedAt: number | null;
}

interface AnswerKey {
  type: T.QuestionType;
  itemId: string | null;
  correctOptionId: string | null;
  correctAnswer: string | null;
  correctMatches: T.MatchPair[] | null;
  explanation: string | null;
  hint: string | null;
  difficulty: T.Difficulty;
}

interface Session {
  id: string;
  mode: T.PracticeMode;
  track: T.Track;
  level: T.PracticeLevel | null;
  category?: string;
  totalQuestions: number;
  hint: T.HintPolicy;
  timer: number | null;
  xpPer: number;
  taskId: string | null;
  startedAt: number;
  questions: T.PracticeQuestion[];
  keys: Map<string, AnswerKey>;
  answers: Map<string, { isCorrect: boolean; xp: number }>;
  finished?: T.PracticeSummary;
}

interface Attempt {
  id: string;
  examId: string;
  number: number;
  status: T.AttemptStatus;
  startedAt: number;
  expiresAt: number;
  submittedAt: number | null;
  questions: T.QuestionPublic[];
  difficulties: T.Difficulty[];
  keys: Map<string, AnswerKey>;
  answers: Map<string, T.ExamAnswerInput>;
  result: T.ExamAttemptResponse["result"];
}

interface Task {
  id: string;
  missionTaskId: string;
  type: T.TaskType;
  titleEn: string;
  titleBn: string;
  targetCount: number;
  progress: number;
  completedAt: number | null;
  examId: string | null;
  examSlug: string | null;
  itemIds: string[];
}

interface Run {
  id: string;
  missionId: string;
  status: T.MissionStatus;
  startedAt: number;
  completedAt: number | null;
  missedDays: number;
  days: { dayNumber: number; status: T.DayStatus; unlocksAt: number; completedAt: number | null; tasks: Task[] }[];
  certificateId: string | null;
  correct: number;
  answered: number;
  lastActive: number;
}

interface Cert {
  id: string;
  code: string;
  holderName: string;
  missionId: string;
  runId: string;
  isPublic: boolean;
  views: number;
  issuedAt: number;
  items: number;
  accuracy: number;
  daysDone: number;
  daysTotal: number;
  finalScore: number | null;
  finalTotal: number | null;
  shareCount: number;
}

const REMINDER_DEFAULTS = { reminderEnabled: true, reminderTime: "20:00", notifyStreak: true, notifyMission: true, notifyExam: false };

interface State {
  user: Omit<T.MeResponse, "xp" | "streak">;
  password: string;
  xp: number;
  streak: { current: number; longest: number; lastActiveOn: string | null };
  goal: { date: string; answered: number; correct: number; xpToday: number };
  progress: Map<string, Prog>;
  sessions: Map<string, Session>;
  attempts: Map<string, Attempt>;
  runs: Map<string, Run>;
  certs: Map<string, Cert>;
  badges: Set<string>;
  heat: Map<string, number>;
}

function missionItems(m: MockMission, day: number): MockItem[] {
  const langs = TRACK_LANGS[m.track];
  const pool = ITEMS.filter((i) => langs.includes(i.lang));
  const per = Math.min(5, pool.length);
  const start = ((day - 1) * per) % pool.length;
  return Array.from({ length: per }, (_, k) => pool[(start + k) % pool.length]);
}

function examFor(m: MockMission) {
  return EXAMS.find((e) => e.track === m.track) ?? EXAMS[1];
}

function makeRun(m: MockMission, startedAt: number, completedDays: number, todayProgress: number[] = []): Run {
  const id = nextId("um");
  const start = startOfDay(startedAt).getTime();
  const days: Run["days"] = Array.from({ length: m.durationDays }, (_, i) => {
    const dayNumber = i + 1;
    const items = missionItems(m, dayNumber);
    const final = dayNumber === m.durationDays;
    const ex = examFor(m);
    const tasks: Task[] = final
      ? [
          { id: nextId("umt"), missionTaskId: `mt_${m.id}_${dayNumber}_r`, type: "REVIEW", titleEn: "Review the whole week", titleBn: "পুরো সপ্তাহের রিভিউ", targetCount: 8, progress: 0, completedAt: null, examId: null, examSlug: null, itemIds: items.map((x) => x.id) },
          { id: nextId("umt"), missionTaskId: `mt_${m.id}_${dayNumber}_e`, type: "EXAM", titleEn: "Final test · score 60%+", titleBn: "ফাইনাল টেস্ট · ৬০%+ পেলেই শেষ", targetCount: 1, progress: 0, completedAt: null, examId: ex.id, examSlug: ex.slug, itemIds: [] },
        ]
      : [
          { id: nextId("umt"), missionTaskId: `mt_${m.id}_${dayNumber}_l`, type: "LEARN_ITEMS", titleEn: `Learn ${items.length} new idioms`, titleBn: `${items.length}টা নতুন ইডিয়ম শেখো`, targetCount: items.length, progress: 0, completedAt: null, examId: null, examSlug: null, itemIds: items.map((x) => x.id) },
          { id: nextId("umt"), missionTaskId: `mt_${m.id}_${dayNumber}_r`, type: "REVIEW", titleEn: "Review 8 due items", titleBn: "বাকি ৮টা রিভিউ করো", targetCount: 8, progress: 0, completedAt: null, examId: null, examSlug: null, itemIds: items.map((x) => x.id) },
          { id: nextId("umt"), missionTaskId: `mt_${m.id}_${dayNumber}_q`, type: "QUIZ", titleEn: "Quiz · 10 questions", titleBn: "কুইজ · ১০টা প্রশ্ন", targetCount: 10, progress: 0, completedAt: null, examId: null, examSlug: null, itemIds: items.map((x) => x.id) },
        ];
    const done = dayNumber <= completedDays;
    if (done) tasks.forEach((t) => ((t.progress = t.targetCount), (t.completedAt = start + i * DAY_MS + 20 * 3600_000)));
    if (dayNumber === completedDays + 1)
      todayProgress.forEach((p, k) => {
        if (tasks[k]) {
          tasks[k].progress = Math.min(p, tasks[k].targetCount);
          if (tasks[k].progress >= tasks[k].targetCount) tasks[k].completedAt = Date.now() - 3600_000;
        }
      });
    return {
      dayNumber,
      status: done ? "COMPLETED" : dayNumber === completedDays + 1 ? "AVAILABLE" : "LOCKED",
      unlocksAt: start + i * DAY_MS,
      completedAt: done ? start + i * DAY_MS + 20 * 3600_000 : null,
      tasks,
    };
  });
  return { id, missionId: m.id, status: "ACTIVE", startedAt, completedAt: null, missedDays: 0, days, certificateId: null, correct: 0, answered: 0, lastActive: Date.now() };
}

function demoState(): State {
  const now = Date.now();
  const progress = new Map<string, Prog>();
  ITEMS.forEach((it, i) => {
    if (i % 5 === 4) return; // some untouched
    const mastered = i % 7 === 0;
    const due = i % 3 === 0 && !mastered;
    progress.set(it.id, {
      status: mastered ? "MASTERED" : i % 2 ? "LEARNING" : "REVIEW",
      bookmarked: [0, 2, 13, 30, 34].includes(i),
      dueAt: due ? now - 3600_000 * (i % 9) : now + DAY_MS * ((i % 6) + 1),
      intervalDays: mastered ? 21 : (i % 6) + 1,
      ease: 2.5,
      repetitions: mastered ? 5 : 2,
      correct: 3 + (i % 4),
      wrong: i % 3,
      lastReviewedAt: now - DAY_MS * (i % 4),
    });
  });
  const heat = new Map<string, number>();
  const r = rng("heat");
  for (let d = 104; d >= 1; d--) {
    const v = r();
    const key = ymd(now - d * DAY_MS);
    if (d <= 12) heat.set(key, 1 + Math.floor(v * 4));
    else if (v > 0.32) heat.set(key, Math.max(1, Math.floor(v * 5)));
  }
  heat.set(ymd(now), 2);

  const runs = new Map<string, Run>();
  const certs = new Map<string, Cert>();
  // finished run + certificate
  const everyday = MISSIONS.find((m) => m.id === "msn_everyday")!;
  const done = makeRun(everyday, now - 30 * DAY_MS, 7);
  done.status = "COMPLETED";
  done.completedAt = now - DAY_MS;
  const cert: Cert = {
    id: "crt_7k2x91", code: "PI-7K2X-91", holderName: "Rahim Uddin", missionId: everyday.id, runId: done.id, isPublic: true, views: 18,
    issuedAt: new Date(2026, 11, 3, 18, 0).getTime(), items: 70, accuracy: 92, daysDone: 7, daysTotal: 7, finalScore: 23, finalTotal: 25, shareCount: 0,
  };
  done.certificateId = cert.id;
  runs.set(done.id, done);
  certs.set(cert.id, cert);
  // active run: day 4 of 7, two of three tasks done
  const starter = MISSIONS.find((m) => m.id === "msn_en_starter")!;
  const active = makeRun(starter, now - 3 * DAY_MS, 3, [5, 8, 0]);
  runs.set(active.id, active);

  return {
    user: {
      id: "usr_demo", name: "Rahim Uddin", email: "demo@phraseidioms.app", image: null, role: "USER", track: "MIXED", level: "INTERMEDIATE",
      practiceLevel: "MEDIUM", dailyGoal: 10, uiLang: "BN", voice: "BN", timezone: "Asia/Dhaka", onboarded: true, createdAt: iso(new Date(2026, 9, 12)),
      ...REMINDER_DEFAULTS,
    },
    password: "demo12345",
    xp: 1120,
    streak: { current: 12, longest: 21, lastActiveOn: ymd(now - DAY_MS) },
    goal: { date: ymd(now), answered: 7, correct: 6, xpToday: 14 },
    progress,
    sessions: new Map(),
    attempts: new Map(),
    runs,
    certs,
    badges: new Set(BADGES.filter((b) => b.earned).map((b) => b.code)),
    heat,
  };
}

function freshState(name: string, email: string, password: string, body: Partial<T.SignUpBody> = {}): State {
  return {
    user: {
      id: nextId("usr"), name, email, image: null, role: "USER", track: body.track ?? "MIXED", level: body.level ?? "BEGINNER",
      practiceLevel: "MEDIUM", dailyGoal: body.dailyGoal ?? 10, uiLang: body.uiLang ?? "BN", voice: "BN", timezone: body.timezone ?? "Asia/Dhaka",
      onboarded: false, createdAt: iso(Date.now()),
      ...REMINDER_DEFAULTS, reminderEnabled: body.reminderEnabled ?? true,
    },
    password,
    xp: 0,
    streak: { current: 0, longest: 0, lastActiveOn: null },
    goal: { date: ymd(Date.now()), answered: 0, correct: 0, xpToday: 0 },
    progress: new Map(),
    sessions: new Map(),
    attempts: new Map(),
    runs: new Map(),
    certs: new Map(),
    badges: new Set(),
    heat: new Map(),
  };
}

const accounts = new Map<string, State>();
let S: State | null = null;
let failedLogins = 0;

function me(): State {
  if (!S) unauthorized();
  if (S.goal.date !== ymd(Date.now())) S.goal = { date: ymd(Date.now()), answered: 0, correct: 0, xpToday: 0 };
  return S;
}

function tokenFor(email: string) {
  return `mock.${btoaSafe(email)}`;
}
function btoaSafe(s: string) {
  return s.replace(/[^a-z0-9]/gi, (c) => "_" + c.charCodeAt(0).toString(16));
}

/** Called by the auth provider on app start with a stored token. */
export function restoreMockSession(token: string | null): boolean {
  if (!token?.startsWith("mock.")) return false;
  for (const [email, st] of accounts) if (tokenFor(email) === token) return (S = st), true;
  if (token === tokenFor("demo@phraseidioms.app")) {
    const st = demoState();
    accounts.set(st.user.email!, st);
    S = st;
    return true;
  }
  return false;
}

// ---------------------------------------------------------------------------------------------
// projections
// ---------------------------------------------------------------------------------------------

function itemRef(i: MockItem): T.ItemRef {
  return { id: i.id, slug: i.slug, lang: i.lang, text: i.text, meaningEn: i.meaningEn, meaningBn: i.meaningBn };
}
function catRef(slug: string): T.CategoryRef | null {
  const c = catBySlug.get(slug);
  return c ? { id: c.id, slug: c.slug, nameEn: c.nameEn, nameBn: c.nameBn, icon: c.icon } : null;
}
function progLite(st: State, i: MockItem): T.ItemProgressLite | null {
  const p = st.progress.get(i.id);
  return p ? { status: p.status, bookmarked: p.bookmarked, dueAt: p.dueAt ? iso(p.dueAt) : null } : null;
}
function itemSummary(st: State, i: MockItem): T.ItemSummary {
  return { ...itemRef(i), type: i.type, difficulty: i.difficulty, category: catRef(i.category), progress: progLite(st, i) };
}
function streakOf(st: State): T.Streak {
  const today = ymd(Date.now());
  const todayCounted = st.streak.lastActiveOn === today;
  return { ...st.streak, todayCounted, atRisk: st.streak.current > 0 && !todayCounted };
}
function goalOf(st: State): T.DailyGoal {
  const g = st.goal;
  const target = st.user.dailyGoal;
  return { date: g.date, target, answered: g.answered, correct: g.correct, remaining: Math.max(0, target - g.answered), done: g.answered >= target, xpToday: g.xpToday };
}
function meOf(st: State): T.MeResponse {
  return { ...st.user, xp: xpLevel(st.xp), streak: streakOf(st) };
}
function missionRef(m: MockMission): T.MissionRef {
  return { id: m.id, slug: m.slug, titleEn: m.titleEn, titleBn: m.titleBn, durationDays: m.durationDays, track: m.track, difficulty: m.difficulty, graceDays: m.graceDays, xpReward: m.xpReward, coverImage: null };
}
function taskOut(t: Task, run: Run): T.UserTask {
  const m = MISSIONS.find((x) => x.id === run.missionId)!;
  const mode: T.PracticeMode = t.type === "LEARN_ITEMS" ? "FLASHCARD" : "MISSION";
  return {
    id: t.id, missionTaskId: t.missionTaskId, type: t.type, titleEn: t.titleEn, titleBn: t.titleBn, targetCount: t.targetCount,
    progress: t.progress, completed: !!t.completedAt, completedAt: t.completedAt ? iso(t.completedAt) : null, examId: t.examId, examSlug: t.examSlug,
    practice: t.type === "EXAM" ? null : { mode, track: m.track, count: t.targetCount, userMissionTaskId: t.id },
  };
}
function refreshRun(run: Run) {
  // unlock days whose time has come
  const now = Date.now();
  run.days.forEach((d) => {
    if (d.status === "LOCKED" && d.unlocksAt <= now && run.status === "ACTIVE") {
      const prev = run.days[d.dayNumber - 2];
      if (!prev || prev.status === "COMPLETED") d.status = "AVAILABLE";
    }
  });
}
function todayOf(run: Run): T.TodaySummary | null {
  if (run.status !== "ACTIVE") return null;
  const d = run.days.find((x) => x.status === "AVAILABLE" || x.status === "MISSED");
  if (!d) return null;
  const m = MISSIONS.find((x) => x.id === run.missionId)!;
  const [en, bn] = m.dayThemes[d.dayNumber - 1] ?? [`Day ${d.dayNumber}`, `দিন ${d.dayNumber}`];
  return {
    dayNumber: d.dayNumber, status: d.status, titleEn: en, titleBn: bn, isCatchUp: d.status === "MISSED",
    tasksDone: d.tasks.filter((t) => t.completedAt).length, tasksTotal: d.tasks.length, tasks: d.tasks.map((t) => taskOut(t, run)),
  };
}
function runSummary(run: Run): T.UserMissionSummary {
  refreshRun(run);
  const m = MISSIONS.find((x) => x.id === run.missionId)!;
  const completed = run.days.filter((d) => d.status === "COMPLETED").length;
  const next = run.days.find((d) => d.status === "LOCKED");
  return {
    id: run.id, mission: missionRef(m), status: run.status,
    currentDay: Math.min(m.durationDays, completed + 1), missedDays: run.missedDays, graceLeft: Math.max(0, m.graceDays - run.missedDays),
    daysCompleted: completed, startedAt: iso(run.startedAt), completedAt: run.completedAt ? iso(run.completedAt) : null,
    days: run.days.map((d) => ({
      dayNumber: d.dayNumber, status: d.status, unlocksOn: ymd(d.unlocksAt), completedAt: d.completedAt ? iso(d.completedAt) : null,
      titleEn: m.dayThemes[d.dayNumber - 1]?.[0] ?? `Day ${d.dayNumber}`, titleBn: m.dayThemes[d.dayNumber - 1]?.[1] ?? `দিন ${d.dayNumber}`,
    })),
    today: todayOf(run),
    nextUnlock: next && run.status === "ACTIVE" ? { dayNumber: next.dayNumber, unlocksAt: iso(Math.max(next.unlocksAt, startOfDay(Date.now() + DAY_MS).getTime())) } : null,
    certificateId: run.certificateId,
  };
}
function nextSaturday() {
  const d = new Date();
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
function examSummary(st: State, e: (typeof EXAMS)[number]): T.ExamSummary {
  const mine = [...st.attempts.values()].filter((a) => a.examId === e.id);
  const graded = mine.filter((a) => a.result);
  const best = graded.sort((a, b) => b.result!.score - a.result!.score)[0];
  const inProgress = mine.find((a) => a.status === "IN_PROGRESS" && a.expiresAt > Date.now());
  return {
    id: e.id, slug: e.slug, titleEn: e.titleEn, titleBn: e.titleBn, descriptionEn: e.descriptionEn, descriptionBn: e.descriptionBn, track: e.track,
    difficulty: e.difficulty, durationMin: e.durationMin, passPercent: e.passPercent, isFree: true, maxAttempts: e.maxAttempts, questionCount: e.questionCount,
    totalMarks: e.questionCount, myAttempts: mine.length,
    myBest: best?.result ? { percentage: best.result.percentage, passed: best.result.passed, score: best.result.score } : null,
    inProgressAttemptId: inProgress?.id ?? null, locked: e.maxAttempts != null && mine.length >= e.maxAttempts && !inProgress,
    weekly: /sprint/i.test(e.slug), endsAt: /sprint/i.test(e.slug) ? iso(nextSaturday()) : null, participants: e.participants,
  };
}
function certOut(c: Cert): T.CertificateResponse {
  const m = MISSIONS.find((x) => x.id === c.missionId)!;
  const shareTrack: T.ShareTrack = m.track === "ENGLISH" ? "EN" : m.track === "BANGLA" ? "BN" : "MIX";
  return {
    id: c.id, code: c.code, holderName: c.holderName, missionTitle: m.titleEn, track: m.track, shareTrack,
    stats: { items: c.items, accuracy: c.accuracy, daysDone: c.daysDone, daysTotal: c.daysTotal, finalScore: c.finalScore, finalTotal: c.finalTotal, difficulty: m.difficulty },
    isPublic: c.isPublic, views: c.views, revokedAt: null, revokeReason: null, issuedAt: iso(c.issuedAt), verifyUrl: verifyUrl(c.code),
    pdfUrl: null, imageUrl: null, userMissionId: c.runId, missionSlug: m.slug, shareCount: c.shareCount,
  };
}

// ---------------------------------------------------------------------------------------------
// questions
// ---------------------------------------------------------------------------------------------

function pickDistractors(item: MockItem, n: number, close: boolean, rand: () => number, lang: T.Lang = item.lang): MockItem[] {
  let pool = ITEMS.filter((x) => x.id !== item.id && x.lang === lang && x.slug !== item.equivalent && x.meaningBn !== item.meaningBn);
  if (close) {
    const near = pool.filter((x) => x.category === item.category || x.difficulty === item.difficulty);
    if (near.length >= n) pool = near;
  }
  return shuffle(pool, rand).slice(0, n);
}

function hintFor(item: MockItem, type: T.QuestionType, policy: T.HintPolicy): string | null {
  if (policy === "NEVER") return null;
  if (type === "FILL_BLANK" || type === "MATCH") return item.meaningBn;
  const ex = item.examples[0];
  if (!ex) return null;
  return item.lang === "EN" ? ex.translation : ex.sentence.replace(item.text, "…");
}

function makeQuestion(item: MockItem, type: T.QuestionType, level: ConcreteLevel, policy: T.HintPolicy, rand: () => number, track: T.Track): { q: T.QuestionPublic; key: AnswerKey } {
  const cfg = LEVELS[level];
  const id = nextId("q");
  const optCount = cfg.options;
  const close = level === "HARD";
  const base = { id, type, lang: item.lang, match: null, marks: 1 } as const;
  const explanation = item.explanation ?? `${item.text} — ${item.meaningEn}. ${item.examples[0]?.sentence ?? ""}`.trim();
  const keyBase = { type, itemId: item.id, correctMatches: null, explanation, difficulty: item.difficulty };

  if (type === "MCQ_REVERSE") {
    // MIXED: Bangla item → pick its English equivalent (the bridge)
    const eq = item.equivalent ? itemBySlug.get(item.equivalent) : undefined;
    if (track === "MIXED" && eq && eq.lang !== item.lang) {
      const opts = shuffle([eq, ...pickDistractors(eq, optCount - 1, close, rand)], rand);
      const options = opts.map((o) => ({ id: `${id}_${o.id}`, text: o.text }));
      return {
        q: { ...base, instructionEn: `Pick the ${eq.lang === "EN" ? "English" : "Bangla"} equivalent`, instructionBn: eq.lang === "EN" ? "ইংলিশে একই অর্থের কোনটা?" : "বাংলায় একই অর্থের কোনটা?", prompt: item.text, options, hint: hintFor(item, type, policy) },
        key: { ...keyBase, correctOptionId: `${id}_${eq.id}`, correctAnswer: eq.text, hint: hintFor(item, type, policy) },
      };
    }
    const opts = shuffle([item, ...pickDistractors(item, optCount - 1, close, rand)], rand);
    const options = opts.map((o) => ({ id: `${id}_${o.id}`, text: o.text }));
    return {
      q: { ...base, instructionEn: "Which one means this?", instructionBn: "কোনটার মানে এটা?", prompt: item.meaningBn, options, hint: policy === "NEVER" ? null : item.meaningEn },
      key: { ...keyBase, correctOptionId: `${id}_${item.id}`, correctAnswer: item.text, hint: item.meaningEn },
    };
  }

  if (type === "FILL_BLANK") {
    const ex = item.examples.find((e) => e.sentence.toLowerCase().includes(item.text.toLowerCase()));
    if (ex) {
      const at = ex.sentence.toLowerCase().indexOf(item.text.toLowerCase());
      const prompt = ex.sentence.slice(0, at) + "_____" + ex.sentence.slice(at + item.text.length);
      const opts = shuffle([item, ...pickDistractors(item, optCount - 1, close, rand)], rand);
      const options = opts.map((o) => ({ id: `${id}_${o.id}`, text: o.text.toLowerCase() === o.text ? o.text : o.lang === "EN" ? o.text.charAt(0).toLowerCase() + o.text.slice(1) : o.text }));
      return {
        q: { ...base, instructionEn: "Complete the sentence", instructionBn: "বাক্যটা পূরণ করো", prompt, options, hint: hintFor(item, type, policy) },
        key: { ...keyBase, correctOptionId: `${id}_${item.id}`, correctAnswer: item.text, hint: item.meaningBn },
      };
    }
    return makeQuestion(item, "MCQ_MEANING", level, policy, rand, track);
  }

  if (type === "TRUE_FALSE") {
    const truth = rand() > 0.5;
    const other = pickDistractors(item, 1, true, rand)[0];
    const shown = truth || !other ? item.meaningBn : other.meaningBn;
    const isTrue = truth || !other;
    return {
      q: {
        ...base, instructionEn: "Is this meaning right?", instructionBn: "অর্থটা কি ঠিক?", prompt: `${item.text}\n${shown}`,
        options: [{ id: `${id}_true`, text: "True · সত্য" }, { id: `${id}_false`, text: "False · মিথ্যা" }], hint: hintFor(item, type, policy),
      },
      key: { ...keyBase, correctOptionId: `${id}_${isTrue ? "true" : "false"}`, correctAnswer: isTrue ? "True" : `False — ${item.meaningBn}`, hint: hintFor(item, type, policy) },
    };
  }

  if (type === "MATCH") {
    const group = [item, ...pickDistractors(item, 3, false, rand)];
    const left = group.map((g, k) => ({ id: `${id}_L${k}`, text: g.text }));
    const right = shuffle(group.map((g, k) => ({ id: `${id}_R${k}`, text: g.meaningBn })), rand);
    return {
      q: { ...base, instructionEn: "Match the pairs", instructionBn: "জোড়া মেলাও", prompt: "Tap an idiom, then its Bangla meaning", options: [], match: { left, right }, hint: null },
      key: { ...keyBase, correctOptionId: null, correctAnswer: null, correctMatches: group.map((_, k) => ({ leftId: `${id}_L${k}`, rightId: `${id}_R${k}` })), hint: null },
    };
  }

  // MCQ_MEANING
  const opts = shuffle([item, ...pickDistractors(item, optCount - 1, close, rand)], rand);
  const options = opts.map((o) => ({ id: `${id}_${o.id}`, text: o.meaningBn }));
  return {
    q: { ...base, instructionEn: item.lang === "EN" ? "What does it mean?" : "Pick the right meaning", instructionBn: item.lang === "EN" ? "এর মানে কী?" : "বাগধারাটির সঠিক অর্থ কোনটি?", prompt: item.text, options, hint: hintFor(item, "MCQ_MEANING", policy) },
    key: { ...keyBase, type: "MCQ_MEANING", correctOptionId: `${id}_${item.id}`, correctAnswer: item.meaningBn, hint: hintFor(item, "MCQ_MEANING", policy) },
  };
}

function typeMix(level: ConcreteLevel | null, n: number, rand: () => number): T.QuestionType[] {
  const weights: [T.QuestionType, number][] =
    level === "HARD"
      ? [["MCQ_MEANING", 3], ["MCQ_REVERSE", 3], ["FILL_BLANK", 3], ["TRUE_FALSE", 1], ["MATCH", 1]]
      : level === "EASY"
        ? [["MCQ_MEANING", 5], ["TRUE_FALSE", 3], ["MCQ_REVERSE", 1], ["MATCH", 1]]
        : [["MCQ_MEANING", 4], ["MCQ_REVERSE", 2], ["FILL_BLANK", 2], ["TRUE_FALSE", 1], ["MATCH", 1]];
  const total = weights.reduce((s, [, w]) => s + w, 0);
  const out: T.QuestionType[] = [];
  for (let i = 0; i < n; i++) {
    let r = rand() * total;
    for (const [t, w] of weights) {
      r -= w;
      if (r < 0) {
        out.push(t);
        break;
      }
    }
  }
  // the first question is always the classic MCQ (as in the design)
  out[0] = "MCQ_MEANING";
  // at most one MATCH per session
  let seen = false;
  return out.map((t) => (t === "MATCH" ? (seen ? "MCQ_MEANING" : ((seen = true), t)) : t));
}

function interleave(track: T.Track, pool: MockItem[]): MockItem[] {
  if (track !== "MIXED") return pool;
  const en = pool.filter((i) => i.lang === "EN");
  const bn = pool.filter((i) => i.lang === "BN");
  const out: MockItem[] = [];
  for (let k = 0; k < Math.max(en.length, bn.length); k++) {
    if (en[k]) out.push(en[k]);
    if (bn[k]) out.push(bn[k]);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// SRS / XP / streak
// ---------------------------------------------------------------------------------------------

function grade(st: State, itemId: string | null, quality: number): T.SrsState | null {
  if (!itemId) return null;
  const p: Prog = st.progress.get(itemId) ?? { status: "NEW", bookmarked: false, dueAt: null, intervalDays: 0, ease: 2.5, repetitions: 0, correct: 0, wrong: 0, lastReviewedAt: null };
  if (quality >= 3) {
    p.repetitions += 1;
    p.intervalDays = p.repetitions === 1 ? 1 : p.repetitions === 2 ? 3 : Math.round(p.intervalDays * p.ease);
    p.correct += 1;
  } else {
    p.repetitions = 0;
    p.intervalDays = 1;
    p.wrong += 1;
  }
  p.ease = Math.max(1.3, p.ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  p.status = p.intervalDays >= 21 ? "MASTERED" : p.repetitions >= 2 ? "REVIEW" : "LEARNING";
  p.dueAt = Date.now() + p.intervalDays * DAY_MS;
  p.lastReviewedAt = Date.now();
  st.progress.set(itemId, p);
  return { status: p.status, intervalDays: p.intervalDays, easeFactor: Math.round(p.ease * 100) / 100, repetitions: p.repetitions, dueAt: iso(p.dueAt) };
}

function addXp(st: State, n: number) {
  st.xp += n;
  st.goal.xpToday += n;
  const key = ymd(Date.now());
  st.heat.set(key, Math.min(4, Math.ceil((st.goal.answered / Math.max(1, st.user.dailyGoal)) * 2) || 1));
}

function countToday(st: State): boolean {
  const today = ymd(Date.now());
  if (st.streak.lastActiveOn === today) return false;
  const yesterday = ymd(Date.now() - DAY_MS);
  st.streak.current = st.streak.lastActiveOn === yesterday ? st.streak.current + 1 : 1;
  st.streak.longest = Math.max(st.streak.longest, st.streak.current);
  st.streak.lastActiveOn = today;
  return true;
}

function findTask(st: State, taskId: string | null): { run: Run; day: Run["days"][number]; task: Task } | null {
  if (!taskId) return null;
  for (const run of st.runs.values())
    for (const day of run.days) {
      const task = day.tasks.find((t) => t.id === taskId);
      if (task) return { run, day, task };
    }
  return null;
}

function bumpTask(st: State, taskId: string | null, by: number): T.TaskProgress | null {
  const f = findTask(st, taskId);
  if (!f) return null;
  const { run, day, task } = f;
  const wasDone = !!task.completedAt;
  task.progress = Math.min(task.targetCount, task.progress + by);
  if (!wasDone && task.progress >= task.targetCount) task.completedAt = Date.now();
  let dayCompleted = false;
  let missionCompleted = false;
  if (day.status !== "COMPLETED" && day.tasks.every((t) => t.completedAt)) {
    day.status = "COMPLETED";
    day.completedAt = Date.now();
    dayCompleted = true;
    addXp(st, 20);
    if (countToday(st)) addXp(st, 5);
    const m = MISSIONS.find((x) => x.id === run.missionId)!;
    if (run.days.every((d) => d.status === "COMPLETED")) {
      missionCompleted = true;
      run.status = "COMPLETED";
      run.completedAt = Date.now();
      addXp(st, m.xpReward);
      const cert: Cert = {
        id: nextId("crt"), code: `PI-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.floor(10 + Math.random() * 89)}`,
        holderName: st.user.name ?? "Learner", missionId: m.id, runId: run.id, isPublic: true, views: 0, issuedAt: Date.now(),
        items: run.days.reduce((s, d) => s + (d.tasks.find((t) => t.type === "LEARN_ITEMS")?.targetCount ?? 0), 0),
        accuracy: run.answered ? Math.round((run.correct / run.answered) * 100) : 90, daysDone: m.durationDays, daysTotal: m.durationDays,
        finalScore: null, finalTotal: null, shareCount: 0,
      };
      st.certs.set(cert.id, cert);
      run.certificateId = cert.id;
      st.badges.add(m.badge.code);
    } else {
      // next day unlocks at midnight (or now if it is already due)
      const next = run.days[day.dayNumber];
      if (next) {
        next.unlocksAt = Math.max(next.unlocksAt, startOfDay(Date.now() + DAY_MS).getTime());
        refreshRun(run);
      }
    }
  }
  run.lastActive = Date.now();
  return { id: task.id, type: task.type, progress: task.progress, targetCount: task.targetCount, completed: !!task.completedAt, dayCompleted, missionCompleted, certificateId: run.certificateId };
}

// ---------------------------------------------------------------------------------------------
// exams
// ---------------------------------------------------------------------------------------------

function attemptOut(st: State, a: Attempt): T.ExamAttemptResponse {
  const e = EXAMS.find((x) => x.id === a.examId)!;
  if (a.status === "IN_PROGRESS" && a.expiresAt <= Date.now()) submitAttempt(st, a, "EXPIRED");
  const graded = a.status !== "IN_PROGRESS";
  return {
    id: a.id,
    exam: { id: e.id, slug: e.slug, titleEn: e.titleEn, titleBn: e.titleBn, track: e.track, difficulty: e.difficulty, durationMin: e.durationMin, passPercent: e.passPercent },
    status: a.status, attemptNumber: a.number, resumed: false, startedAt: iso(a.startedAt), expiresAt: iso(a.expiresAt),
    submittedAt: a.submittedAt ? iso(a.submittedAt) : null, serverNow: iso(Date.now()), remainingSec: Math.max(0, Math.round((a.expiresAt - Date.now()) / 1000)),
    questions: a.questions.map((q, k) => {
      const ans = a.answers.get(q.id);
      const key = a.keys.get(q.id)!;
      return {
        ...q,
        difficulty: a.difficulties[k],
        answer: ans ? { selectedOptionId: ans.selectedOptionId ?? null, answerText: ans.answerText ?? null, matches: ans.matches } : null,
        review: graded
          ? {
              isCorrect: isRight(key, ans), marksAwarded: isRight(key, ans) ? 1 : 0, correctOptionId: key.correctOptionId, correctAnswer: key.correctAnswer,
              correctMatches: key.correctMatches, explanation: key.explanation, item: key.itemId ? itemRef(itemById.get(key.itemId)!) : null,
            }
          : null,
      };
    }),
    result: a.result,
  };
}

function isRight(key: AnswerKey, ans?: { selectedOptionId?: string | null; answerText?: string | null; matches?: T.MatchPair[] }): boolean {
  if (!ans) return false;
  if (key.correctMatches) {
    if (!ans.matches || ans.matches.length !== key.correctMatches.length) return false;
    return key.correctMatches.every((p) => ans.matches!.some((m) => m.leftId === p.leftId && m.rightId === p.rightId));
  }
  if (ans.selectedOptionId) return ans.selectedOptionId === key.correctOptionId;
  if (ans.answerText && key.correctAnswer) return ans.answerText.trim().toLowerCase() === key.correctAnswer.trim().toLowerCase();
  return false;
}

function submitAttempt(st: State, a: Attempt, status: T.AttemptStatus = "SUBMITTED") {
  if (a.status !== "IN_PROGRESS") return;
  const e = EXAMS.find((x) => x.id === a.examId)!;
  a.status = status;
  a.submittedAt = Math.min(Date.now(), a.expiresAt);
  let correct = 0;
  const byDiff = new Map<T.Difficulty, { correct: number; total: number }>();
  a.questions.forEach((q, k) => {
    const ok = isRight(a.keys.get(q.id)!, a.answers.get(q.id));
    if (ok) correct++;
    const d = a.difficulties[k];
    const b = byDiff.get(d) ?? { correct: 0, total: 0 };
    b.total++;
    if (ok) b.correct++;
    byDiff.set(d, b);
    const key = a.keys.get(q.id)!;
    grade(st, key.itemId, ok ? 4 : 1);
  });
  const total = a.questions.length;
  const pct = Math.round((correct / total) * 1000) / 10;
  const passed = pct >= e.passPercent;
  const prevPass = [...st.attempts.values()].some((x) => x.examId === e.id && x.id !== a.id && x.result?.passed);
  const xp = correct * 2 + (passed && !prevPass ? 20 : 0);
  addXp(st, xp);
  const board = boardScores(e.id, total);
  const position = board.filter((s) => s > correct).length + 1;
  const of = e.participants;
  let missionTask: T.TaskProgress | null = null;
  if (passed) {
    for (const run of st.runs.values()) {
      if (run.status !== "ACTIVE") continue;
      const day = run.days.find((d) => d.status === "AVAILABLE");
      const task = day?.tasks.find((t) => t.type === "EXAM" && t.examId === e.id && !t.completedAt);
      if (task) {
        missionTask = bumpTask(st, task.id, 1);
        const cert = run.certificateId ? st.certs.get(run.certificateId) : null;
        if (cert) {
          cert.finalScore = correct;
          cert.finalTotal = total;
          cert.accuracy = Math.round(pct);
        }
      }
    }
  }
  a.result = {
    score: correct, totalMarks: total, percentage: pct, passed, xpEarned: xp, correctCount: correct,
    durationSec: Math.round(((a.submittedAt ?? Date.now()) - a.startedAt) / 1000),
    byDifficulty: DIFF_ORDER.filter((d) => byDiff.has(d)).map((d) => ({ difficulty: d, ...byDiff.get(d)! })),
    rank: { position, of, percentile: Math.max(1, Math.round((position / of) * 100)) }, firstPass: passed && !prevPass, missionTask,
  };
}

function boardScores(examId: string, total: number): number[] {
  const r = rng(examId);
  return PEOPLE.map((_, k) => Math.max(1, Math.round(total * (0.98 - k * 0.025 - r() * 0.02))));
}

function makeAttempt(st: State, examId: string, number: number, startedAt: number): Attempt {
  const e = EXAMS.find((x) => x.id === examId)!;
  const rand = rng(`${examId}:${number}`);
  const langs = TRACK_LANGS[e.track];
  const pool = interleave(e.track, shuffle(ITEMS.filter((i) => langs.includes(i.lang)), rand));
  const types: T.QuestionType[] = ["MCQ_MEANING", "MCQ_REVERSE", "FILL_BLANK", "TRUE_FALSE", "MCQ_MEANING"];
  const level: T.PracticeLevel = e.difficulty === "ADVANCED" ? "HARD" : "MEDIUM";
  const questions: T.QuestionPublic[] = [];
  const keys = new Map<string, AnswerKey>();
  const difficulties: T.Difficulty[] = [];
  for (let k = 0; k < e.questionCount; k++) {
    const item = pool[k % pool.length];
    const { q, key } = makeQuestion(item, types[k % types.length], level, "NEVER", rand, e.track);
    questions.push(q);
    keys.set(q.id, key);
    difficulties.push(item.difficulty);
  }
  return {
    id: nextId("att"), examId, number, status: "IN_PROGRESS", startedAt, expiresAt: startedAt + e.durationMin * 60_000, submittedAt: null,
    questions, difficulties, keys, answers: new Map(), result: null,
  };
}

function seedAttempts(st: State) {
  if (st.user.id !== "usr_demo" || st.attempts.size) return;
  const e = EXAMS.find((x) => x.id === "exm_en_set1")!;
  [
    { n: 1, at: Date.now() - 13 * DAY_MS, right: 21 },
    { n: 2, at: Date.now() - 6 * DAY_MS, right: 26 },
  ].forEach(({ n, at, right }) => {
    const a = makeAttempt(st, e.id, n, at);
    a.questions.forEach((q, k) => {
      const key = a.keys.get(q.id)!;
      if (k < right) a.answers.set(q.id, { questionId: q.id, selectedOptionId: key.correctOptionId, matches: key.correctMatches ?? undefined });
      else a.answers.set(q.id, { questionId: q.id, selectedOptionId: q.options.find((o) => o.id !== key.correctOptionId)?.id ?? null });
    });
    a.expiresAt = at + 15 * 60_000;
    const realNow = Date.now;
    Date.now = () => at + (n === 1 ? 15 : 13.6) * 60_000;
    submitAttempt(st, a);
    Date.now = realNow;
    st.attempts.set(a.id, a);
  });
  st.xp = 1120;
}

// ---------------------------------------------------------------------------------------------
// the API
// ---------------------------------------------------------------------------------------------

function buildMockQuestion(item: MockItem, type: T.QuestionType, level: ConcreteLevel, hint: T.HintPolicy, flash: boolean, track: T.Track, rand: () => number): { question: T.PracticeQuestion; key: AnswerKey } {
  if (flash) {
    const id = nextId("q");
    const eq = item.equivalent ? itemBySlug.get(item.equivalent) : undefined;
    const ex = item.examples[0];
    return {
      question: {
        id, type: "MCQ_MEANING", lang: item.lang, instructionEn: "How well did you remember it?", instructionBn: "কতটা মনে ছিল?", prompt: item.text,
        options: [], match: null, hint: null, itemId: item.id,
        card: { item: { ...itemRef(item), type: item.type, difficulty: item.difficulty }, example: ex ? { id: `${item.id}_ex0`, sentence: ex.sentence, translation: ex.translation } : null, equivalent: eq ? itemRef(eq) : null },
      },
      key: { type: "MCQ_MEANING", itemId: item.id, correctOptionId: null, correctAnswer: item.meaningBn, correctMatches: null, explanation: null, hint: null, difficulty: item.difficulty },
    };
  }
  const { q, key } = makeQuestion(item, type, level, hint, rand, track);
  return { question: { ...q, itemId: item.id, card: null }, key };
}

function pickMockPool(track: T.Track, diffs: T.Difficulty[], category?: string, usedItemIds?: Set<string>): MockItem[] {
  const langs = TRACK_LANGS[track];
  let pool = ITEMS.filter((i) => langs.includes(i.lang) && diffs.includes(i.difficulty) && (!category || i.category === category) && !usedItemIds?.has(i.id));
  if (!pool.length) pool = ITEMS.filter((i) => langs.includes(i.lang) && diffs.includes(i.difficulty) && (!category || i.category === category));
  if (!pool.length) pool = ITEMS.filter((i) => langs.includes(i.lang));
  return interleave(track, shuffle(pool));
}

export const mockApi: Api = {
  // ---- auth -----------------------------------------------------------------------------------
  async signUp(b) {
    await wait(500);
    const email = b.email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new ApiError({ status: 400, code: "INVALID_EMAIL", message: "Invalid email", messageKey: "auth.email_invalid" });
    if (b.password.length < 8) throw new ApiError({ status: 400, code: "PASSWORD_TOO_SHORT", message: "Password too short", messageKey: "auth.password_weak" });
    if (accounts.has(email) || email === "demo@phraseidioms.app") throw new ApiError({ status: 422, code: "USER_ALREADY_EXISTS", message: "User already exists", messageKey: "auth.email_taken" });
    const st = freshState(b.name.trim(), email, b.password, b);
    accounts.set(email, st);
    S = st;
    return { token: tokenFor(email), user: { id: st.user.id, name: st.user.name, email, image: null } };
  },
  async signIn(b) {
    await wait(500);
    const email = b.email.trim().toLowerCase();
    if (failedLogins >= 5) throw new ApiError({ status: 429, code: "RATE_LIMITED", message: "Too many tries", messageKey: "auth.too_many_tries", vars: { min: 15 } });
    let st = accounts.get(email);
    if (!st && email === "demo@phraseidioms.app") {
      st = demoState();
      accounts.set(email, st);
    }
    if (!st || st.password !== b.password) {
      failedLogins++;
      throw new ApiError({ status: 401, code: "INVALID_EMAIL_OR_PASSWORD", message: "Invalid email or password", messageKey: "auth.login_failed", vars: { left: Math.max(0, 5 - failedLogins) } });
    }
    failedLogins = 0;
    S = st;
    return { token: tokenFor(email), user: { id: st.user.id, name: st.user.name, email, image: null } };
  },
  async signOut() {
    await wait(100);
    S = null;
  },
  async getSession() {
    await wait(80);
    if (!S) return null;
    return { token: tokenFor(S.user.email!), user: { id: S.user.id, name: S.user.name, email: S.user.email!, image: S.user.image } };
  },
  async requestPasswordReset(email) {
    await wait(500);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) throw new ApiError({ status: 400, code: "INVALID_EMAIL", message: "Invalid email", messageKey: "auth.email_invalid" });
  },
  async resetPassword(token, newPassword) {
    await wait(500);
    if (!token || token === "expired") throw new ApiError({ status: 400, code: "INVALID_TOKEN", message: "Invalid token", messageKey: "auth.reset_expired" });
    if (newPassword.length < 8) throw new ApiError({ status: 400, code: "PASSWORD_TOO_SHORT", message: "Password too short", messageKey: "auth.password_weak" });
    const demo = accounts.get("demo@phraseidioms.app");
    if (demo) demo.password = newPassword;
  },

  // ---- me -------------------------------------------------------------------------------------
  async deleteMe() {
    await wait(200);
    me();
    S = null;
  },
  async getMe() {
    await wait(120);
    return meOf(me());
  },
  async updateMe(b) {
    await wait(150);
    const st = me();
    Object.assign(st.user, Object.fromEntries(Object.entries(b).filter(([, v]) => v !== undefined)));
    return meOf(st);
  },
  async registerPushToken() {
    await wait(80);
    return { ok: true };
  },

  // ---- home -----------------------------------------------------------------------------------
  async getHome() {
    await wait();
    const st = me();
    seedAttempts(st);
    const now = Date.now();
    const langs = TRACK_LANGS[st.user.track];
    const dueCount = [...st.progress.entries()].filter(([id, p]) => p.dueAt != null && p.dueAt <= now && langs.includes(itemById.get(id)!.lang)).length;
    const active = [...st.runs.values()].filter((r) => r.status === "ACTIVE").sort((a, b) => b.lastActive - a.lastActive)[0];
    const pool = ITEMS.filter((i) => langs.includes(i.lang) && i.equivalent);
    const daily = pool[Math.floor(now / DAY_MS) % pool.length] ?? ITEMS[0];
    const eq = daily.equivalent ? itemBySlug.get(daily.equivalent) : undefined;
    const exams = EXAMS.filter((e) => st.user.track === "MIXED" || e.track === st.user.track || e.track === "MIXED");
    const suggested = exams.find((e) => !examSummary(st, e).myAttempts) ?? exams[0];
    return {
      user: {
        id: st.user.id, name: st.user.name, firstName: st.user.name?.split(/\s+/)[0] ?? null, image: st.user.image, track: st.user.track,
        uiLang: st.user.uiLang, voice: st.user.voice, timezone: st.user.timezone, practiceLevel: st.user.practiceLevel,
      },
      xp: xpLevel(st.xp),
      streak: streakOf(st),
      goal: goalOf(st),
      dueCount,
      activeMission: active ? runSummary(active) : null,
      suggestedExam: suggested ? examSummary(st, suggested) : null,
      dailyItem: { ...itemSummary(st, daily), equivalent: eq ? itemRef(eq) : null },
      unreadBadges: 1,
    };
  },

  // ---- library --------------------------------------------------------------------------------
  async getCategories(q) {
    await wait(150);
    const st = me();
    const langs = TRACK_LANGS[q?.track ?? st.user.track];
    return {
      items: CATEGORIES.map((c) => ({
        id: c.id, slug: c.slug, nameEn: c.nameEn, nameBn: c.nameBn, icon: c.icon, sortOrder: c.sortOrder,
        itemCount: ITEMS.filter((i) => i.category === c.slug && langs.includes(i.lang)).length,
        learnedCount: ITEMS.filter((i) => i.category === c.slug && langs.includes(i.lang) && (st.progress.get(i.id)?.status ?? "NEW") !== "NEW").length,
        masteredCount: ITEMS.filter((i) => i.category === c.slug && langs.includes(i.lang) && st.progress.get(i.id)?.status === "MASTERED").length,
      })),
    };
  },
  async getItems(q = {}) {
    await wait(180);
    const st = me();
    const langs = TRACK_LANGS[q.track ?? st.user.track];
    const needle = q.q?.trim().toLowerCase();
    let list = ITEMS.filter((i) => langs.includes(i.lang));
    if (q.category) list = list.filter((i) => i.category === q.category);
    if (q.difficulty) list = list.filter((i) => i.difficulty === q.difficulty);
    if (q.bookmarked === "1") list = list.filter((i) => st.progress.get(i.id)?.bookmarked);
    if (q.status) list = list.filter((i) => (st.progress.get(i.id)?.status ?? "NEW") === q.status);
    if (needle) list = list.filter((i) => [i.text, i.meaningEn, i.meaningBn].some((s) => s.toLowerCase().includes(needle)));
    list = interleave(q.track ?? st.user.track, list);
    const limit = q.limit ?? 20;
    const start = q.cursor ? Number(q.cursor) : 0;
    const page = list.slice(start, start + limit);
    return { items: page.map((i) => itemSummary(st, i)), nextCursor: start + limit < list.length ? String(start + limit) : null };
  },
  async getItem(slug) {
    await wait(150);
    const st = me();
    const i = itemBySlug.get(slug) ?? notFound();
    const p = st.progress.get(i.id);
    const eqs = ITEMS.filter((x) => x.slug === i.equivalent || x.equivalent === i.slug).filter((x, k, a) => a.indexOf(x) === k && x.lang !== i.lang);
    return {
      ...itemSummary(st, i),
      pronunciation: i.pronunciation, explanation: i.explanation, origin: i.origin, audioUrl: null,
      examples: i.examples.map((e, k) => ({ id: `${i.id}_ex${k}`, sentence: e.sentence, translation: e.translation })),
      equivalents: eqs.map((e) => ({ ...itemRef(e), note: null })),
      progressDetail: p
        ? { status: p.status, bookmarked: p.bookmarked, dueAt: p.dueAt ? iso(p.dueAt) : null, intervalDays: p.intervalDays, repetitions: p.repetitions, correctCount: p.correct, wrongCount: p.wrong, lastReviewedAt: p.lastReviewedAt ? iso(p.lastReviewedAt) : null }
        : null,
    };
  },
  async bookmarkItem(id, b = {}) {
    await wait(100);
    const st = me();
    const p: Prog = st.progress.get(id) ?? { status: "NEW", bookmarked: false, dueAt: null, intervalDays: 0, ease: 2.5, repetitions: 0, correct: 0, wrong: 0, lastReviewedAt: null };
    p.bookmarked = b.bookmarked ?? !p.bookmarked;
    st.progress.set(id, p);
    return { itemId: id, bookmarked: p.bookmarked };
  },
  async markLearned(id, b = {}) {
    await wait(120);
    const st = me();
    const p: Prog = st.progress.get(id) ?? { status: "NEW", bookmarked: false, dueAt: null, intervalDays: 0, ease: 2.5, repetitions: 0, correct: 0, wrong: 0, lastReviewedAt: null };
    const learned = b.learned ?? true;
    if (learned && p.status === "NEW") {
      p.status = "LEARNING";
      p.dueAt = Date.now() + DAY_MS;
    }
    if (!learned) p.status = "NEW";
    st.progress.set(id, p);
    return { itemId: id, status: p.status, missionTask: learned ? bumpTask(st, b.userMissionTaskId ?? null, 1) : null };
  },

  // ---- practice -------------------------------------------------------------------------------
  async startPractice(b) {
    await wait(300);
    const st = me();
    const f = findTask(st, b.userMissionTaskId ?? null);
    const mission = f ? MISSIONS.find((m) => m.id === f.run.missionId)! : null;
    const track: T.Track = mission?.track ?? b.track ?? st.user.track;
    const level: T.PracticeLevel | null = b.mode === "REVIEW" ? null : b.mode === "MISSION" ? (mission?.difficulty === "ADVANCED" ? "HARD" : mission?.difficulty === "BEGINNER" ? "EASY" : "MEDIUM") : (b.level ?? st.user.practiceLevel);
    if (b.level && (b.mode === "QUIZ" || b.mode === "FLASHCARD")) st.user.practiceLevel = b.level;
    const concrete: ConcreteLevel = level === "AUTO" ? "MEDIUM" : (level ?? "MEDIUM");
    const cfg = LEVELS[concrete];
    const hint: T.HintPolicy = level ? cfg.hint : "AFTER_WRONG";
    const count = b.count ?? (f ? Math.max(1, f.task.targetCount - f.task.progress) : st.user.dailyGoal);
    const pickCount = level === "AUTO" ? 1 : count;
    const langs = TRACK_LANGS[track];
    const rand = Math.random;
    let pool: MockItem[];
    if (f) pool = f.task.itemIds.map((id) => itemById.get(id)!).filter(Boolean);
    else if (b.mode === "REVIEW") {
      const now = Date.now();
      pool = ITEMS.filter((i) => langs.includes(i.lang) && (st.progress.get(i.id)?.dueAt ?? Infinity) <= now);
      if (!pool.length) pool = ITEMS.filter((i) => langs.includes(i.lang) && st.progress.has(i.id));
    } else {
      pool = ITEMS.filter((i) => langs.includes(i.lang) && cfg.diffs.includes(i.difficulty) && (!b.category || i.category === b.category));
    }
    if (!pool.length) pool = ITEMS.filter((i) => langs.includes(i.lang));
    pool = interleave(track, shuffle(pool));
    const items = Array.from({ length: pickCount }, (_, k) => pool[k % pool.length]);
    const session: Session = {
      id: nextId("ps"), mode: b.mode, track, level, category: b.category, totalQuestions: count, hint, timer: concrete === "HARD" && b.mode !== "FLASHCARD" ? 20 : null, xpPer: level ? cfg.xp : 2,
      taskId: b.userMissionTaskId ?? null, startedAt: Date.now(), questions: [], keys: new Map(), answers: new Map(),
    };
    const flash = b.mode === "FLASHCARD" || f?.task.type === "LEARN_ITEMS";
    const types = typeMix(level ? concrete : null, items.length, rand);
    items.forEach((item, k) => {
      const { question, key } = buildMockQuestion(item, types[k], concrete, hint, flash, track, rand);
      session.questions.push(question);
      session.keys.set(question.id, key);
    });
    st.sessions.set(session.id, session);
    return {
      sessionId: session.id, mode: b.mode, track, level, currentLevel: level ? concrete : null, hintPolicy: hint, timeLimitSec: session.timer, xpPerCorrect: session.xpPer,
      totalQuestions: count, userMissionTaskId: session.taskId, startedAt: iso(session.startedAt), questions: session.questions, answeredQuestionIds: [],
    };
  },
  async answerPractice(sessionId, b) {
    await wait(140);
    const st = me();
    const s = st.sessions.get(sessionId) ?? notFound();
    const key = s.keys.get(b.questionId) ?? notFound();
    let isCorrect: boolean;
    let quality: number;
    if (b.rating) {
      quality = { AGAIN: 1, HARD: 3, GOOD: 4, EASY: 5 }[b.rating];
      isCorrect = quality >= 3;
    } else {
      isCorrect = isRight(key, { selectedOptionId: b.selectedOptionId, answerText: b.answerText, matches: b.matches });
      quality = isCorrect ? 4 : 1;
    }
    const srs = grade(st, key.itemId, quality);
    const xp = isCorrect ? s.xpPer : 0;
    s.answers.set(b.questionId, { isCorrect, xp });
    st.goal.answered += 1;
    if (isCorrect) st.goal.correct += 1;
    addXp(st, xp);
    if (st.goal.answered >= st.user.dailyGoal) countToday(st);
    const f = findTask(st, s.taskId);
    if (f) {
      f.run.answered++;
      if (isCorrect) f.run.correct++;
    }
    const counts = f && (b.rating || isCorrect || f.task.type === "REVIEW");
    const missionTask = counts ? bumpTask(st, s.taskId, 1) : f ? bumpTask(st, s.taskId, 0) : null;
    const vals = [...s.answers.values()];
    let autoFields: Pick<T.AnswerPracticeResponse, "nextQuestion" | "currentLevel" | "hintPolicy" | "timeLimitSec" | "xpPerCorrect"> = {};
    if (s.level === "AUTO") {
      const nextLevel = computeAdaptiveLevel(vals.map((v) => v.isCorrect));
      const nextCfg = LEVELS[nextLevel];
      const flash = s.mode === "FLASHCARD";
      let nextQuestion: T.PracticeQuestion | null = null;
      if (s.questions.length < s.totalQuestions) {
        const usedIds = new Set(s.questions.map((x) => x.itemId).filter((x): x is string => !!x));
        const pool = pickMockPool(s.track, nextCfg.diffs, s.category, usedIds);
        const item = pool[0];
        if (item) {
          const [qType] = typeMix(nextLevel, 1, Math.random);
          const built = buildMockQuestion(item, qType, nextLevel, nextCfg.hint, flash, s.track, Math.random);
          s.questions.push(built.question);
          s.keys.set(built.question.id, built.key);
          nextQuestion = built.question;
        }
      }
      s.hint = nextCfg.hint;
      s.timer = nextLevel === "HARD" && !flash ? 20 : null;
      s.xpPer = nextCfg.xp;
      autoFields = { nextQuestion, currentLevel: nextLevel, hintPolicy: nextCfg.hint, timeLimitSec: s.timer, xpPerCorrect: nextCfg.xp };
    }
    return {
      questionId: b.questionId, isCorrect, correctOptionId: key.correctOptionId, correctAnswer: key.correctAnswer, correctMatches: key.correctMatches,
      explanation: key.explanation, hint: key.hint, item: key.itemId ? itemRef(itemById.get(key.itemId)!) : null, srs, xpEarned: xp,
      session: { answered: vals.length, correct: vals.filter((v) => v.isCorrect).length, total: s.totalQuestions, xpEarned: vals.reduce((a, v) => a + v.xp, 0) },
      goal: goalOf(st), missionTask, ...autoFields,
    };
  },
  async finishPractice(sessionId) {
    await wait(250);
    const st = me();
    const s = st.sessions.get(sessionId) ?? notFound();
    if (s.finished) return s.finished;
    const vals = [...s.answers.entries()];
    const correct = vals.filter(([, v]) => v.isCorrect).length;
    const answered = vals.length;
    const levelBefore = levelFromXp(st.xp);
    const finishBonus = answered >= s.questions.length ? 5 : 0;
    const extended = countToday(st) || st.streak.lastActiveOn === ymd(Date.now());
    const streakBonus = extended && st.streak.current % 7 === 0 ? 10 : 0;
    addXp(st, finishBonus + streakBonus);
    const items = s.questions
      .filter((q) => s.answers.has(q.id) && q.itemId)
      .map((q) => {
        const it = itemById.get(q.itemId!)!;
        const p = st.progress.get(it.id)!;
        return { item: itemRef(it), isCorrect: s.answers.get(q.id)!.isCorrect, status: p.status, intervalDays: p.intervalDays, dueAt: iso(p.dueAt ?? Date.now()) };
      });
    const f = findTask(st, s.taskId);
    const out: T.PracticeSummary = {
      sessionId, mode: s.mode, track: s.track, level: s.level, total: s.questions.length, answered, correct,
      accuracy: answered ? Math.round((correct / answered) * 100) : 0,
      xpEarned: vals.reduce((a, [, v]) => a + v.xp, 0) + finishBonus + streakBonus, finishBonusXp: finishBonus, streakBonusXp: streakBonus,
      masteredCount: items.filter((i) => i.status === "MASTERED").length, durationSec: Math.round((Date.now() - s.startedAt) / 1000),
      items, streak: { ...streakOf(st), extendedToday: extended }, goal: goalOf(st), xp: xpLevel(st.xp), leveledUp: levelFromXp(st.xp) > levelBefore,
      missionTask: f
        ? { id: f.task.id, type: f.task.type, progress: f.task.progress, targetCount: f.task.targetCount, completed: !!f.task.completedAt, dayCompleted: f.day.status === "COMPLETED", missionCompleted: f.run.status === "COMPLETED", certificateId: f.run.certificateId }
        : null,
    };
    s.finished = out;
    return out;
  },

  // ---- exams ----------------------------------------------------------------------------------
  async getExams(q = {}) {
    await wait();
    const st = me();
    seedAttempts(st);
    return { items: EXAMS.filter((e) => (!q.track || e.track === q.track) && (!q.difficulty || e.difficulty === q.difficulty)).map((e) => examSummary(st, e)) };
  },
  async getExam(slug) {
    await wait();
    const st = me();
    seedAttempts(st);
    const e = EXAMS.find((x) => x.slug === slug || x.id === slug) ?? notFound();
    const mine = [...st.attempts.values()].filter((a) => a.examId === e.id).sort((a, b) => a.number - b.number);
    const types = makeAttempt(st, e.id, 99, Date.now()).questions.reduce((m, q) => m.set(q.type, (m.get(q.type) ?? 0) + 1), new Map<T.QuestionType, number>());
    return {
      ...examSummary(st, e),
      typeBreakdown: [...types.entries()].map(([type, count]) => ({ type, count })),
      attempts: mine.map((a) => ({
        id: a.id, status: a.status, startedAt: iso(a.startedAt), submittedAt: a.submittedAt ? iso(a.submittedAt) : null, score: a.result?.score ?? 0,
        totalMarks: a.questions.length, percentage: a.result?.percentage ?? null, passed: a.result?.passed ?? null, xpEarned: a.result?.xpEarned ?? 0,
      })),
      participants: e.participants,
    };
  },
  async startExamAttempt(examId) {
    await wait(300);
    const st = me();
    const e = EXAMS.find((x) => x.id === examId) ?? notFound();
    const mine = [...st.attempts.values()].filter((a) => a.examId === e.id);
    const open = mine.find((a) => a.status === "IN_PROGRESS" && a.expiresAt > Date.now());
    if (open) return { ...attemptOut(st, open), resumed: true };
    if (e.maxAttempts != null && mine.length >= e.maxAttempts)
      throw new ApiError({ status: 409, code: "LIMIT_REACHED", message: "No attempts left", messageKey: "error.generic" });
    const a = makeAttempt(st, e.id, mine.length + 1, Date.now());
    st.attempts.set(a.id, a);
    return attemptOut(st, a);
  },
  async saveExamAnswers(attemptId, b) {
    await wait(90);
    const st = me();
    const a = st.attempts.get(attemptId) ?? notFound();
    if (a.status !== "IN_PROGRESS" || a.expiresAt <= Date.now())
      throw new ApiError({ status: 409, code: "EXPIRED", message: "Time is up", messageKey: "exam.expired" });
    b.answers.forEach((x) => (x.selectedOptionId || x.answerText || x.matches?.length ? a.answers.set(x.questionId, x) : a.answers.delete(x.questionId)));
    return { saved: b.answers.length, answeredCount: a.answers.size, remainingSec: Math.round((a.expiresAt - Date.now()) / 1000) };
  },
  async submitExamAttempt(attemptId) {
    await wait(400);
    const st = me();
    const a = st.attempts.get(attemptId) ?? notFound();
    submitAttempt(st, a);
    return attemptOut(st, a);
  },
  async getExamAttempt(attemptId) {
    await wait(150);
    const st = me();
    seedAttempts(st); // deep links to a seeded attempt work without visiting the exam list first
    const a = st.attempts.get(attemptId) ?? notFound();
    return attemptOut(st, a);
  },
  async getExamLeaderboard(examId) {
    await wait();
    const st = me();
    const e = EXAMS.find((x) => x.id === examId) ?? notFound();
    const total = e.questionCount;
    const scores = boardScores(e.id, total);
    const r = rng(examId + "t");
    const items: T.LeaderboardEntry[] = PEOPLE.map((name, k) => ({
      rank: k + 1, userId: `u_${k}`, name, image: null, score: scores[k], totalMarks: total, percentage: Math.round((scores[k] / total) * 100),
      timeSec: Math.round(e.durationMin * 60 * (0.45 + r() * 0.4)), isMe: false,
    }));
    const best = [...st.attempts.values()].filter((a) => a.examId === e.id && a.result).sort((a, b) => b.result!.score - a.result!.score)[0];
    const meEntry: T.LeaderboardEntry | null = best?.result
      ? { rank: best.result.rank?.position ?? 37, userId: st.user.id, name: `${st.user.name?.split(" ")[0] ?? "You"}`, image: null, score: best.result.score, totalMarks: total, percentage: Math.round(best.result.percentage), timeSec: best.result.durationSec, isMe: true }
      : null;
    return { items, me: meEntry, total: e.participants };
  },
  async getXpLeaderboard(q = {}) {
    await wait();
    const st = me();
    const r = rng("xp" + (q.period ?? "week"));
    const base = q.period === "all" ? 9000 : 900;
    const items: T.LeaderboardEntry[] = PEOPLE.map((name, k) => ({
      rank: k + 1, userId: `u_${k}`, name, image: null, score: Math.round(base * (1 - k * 0.035) - r() * 20), totalMarks: null, percentage: null, timeSec: null, isMe: false,
    }));
    return { items, me: { rank: 37, userId: st.user.id, name: st.user.name?.split(" ")[0] ?? "You", image: null, score: q.period === "all" ? st.xp : 240, totalMarks: null, percentage: null, timeSec: null, isMe: true }, total: 1284 };
  },

  // ---- missions -------------------------------------------------------------------------------
  async getMissions(q = {}) {
    await wait();
    const st = me();
    return {
      items: MISSIONS.filter((m) => (!q.track || m.track === q.track) && (!q.duration || m.durationDays === q.duration)).map((m) => {
        const run = [...st.runs.values()].filter((r) => r.missionId === m.id).sort((a, b) => b.startedAt - a.startedAt)[0];
        return {
          ...missionRef(m), descriptionEn: m.descriptionEn, descriptionBn: m.descriptionBn,
          badge: { id: `bdg_${m.badge.code}`, ...m.badge }, itemCount: m.durationDays * 10, joinedCount: m.joinedCount, completionRate: m.completionRate,
          myRun: run ? { userMissionId: run.id, status: run.status, currentDay: runSummary(run).currentDay } : null,
        };
      }),
    };
  },
  async getMission(slug) {
    await wait();
    const st = me();
    const m = MISSIONS.find((x) => x.slug === slug || x.id === slug) ?? notFound();
    const sample = makeRun(m, Date.now(), 0);
    const run = [...st.runs.values()].filter((r) => r.missionId === m.id).sort((a, b) => b.startedAt - a.startedAt)[0];
    return {
      ...missionRef(m), descriptionEn: m.descriptionEn, descriptionBn: m.descriptionBn, badge: { id: `bdg_${m.badge.code}`, ...m.badge },
      itemCount: m.durationDays * 10, joinedCount: m.joinedCount, completionRate: m.completionRate,
      myRun: run ? { userMissionId: run.id, status: run.status, currentDay: runSummary(run).currentDay } : null,
      days: sample.days.map((d) => ({
        dayNumber: d.dayNumber, titleEn: m.dayThemes[d.dayNumber - 1]?.[0] ?? `Day ${d.dayNumber}`, titleBn: m.dayThemes[d.dayNumber - 1]?.[1] ?? `দিন ${d.dayNumber}`, xpReward: 20,
        tasks: d.tasks.map((t, k) => ({ id: t.missionTaskId, type: t.type, titleEn: t.titleEn, titleBn: t.titleBn, targetCount: t.targetCount, examId: t.examId, examSlug: t.examSlug, sortOrder: k })),
      })),
    };
  },
  async joinMission(missionId) {
    await wait(350);
    const st = me();
    const m = MISSIONS.find((x) => x.id === missionId) ?? notFound();
    const existing = [...st.runs.values()].find((r) => r.missionId === m.id && r.status === "ACTIVE");
    if (existing) return runSummary(existing);
    const run = makeRun(m, Date.now(), 0);
    st.runs.set(run.id, run);
    return runSummary(run);
  },
  async getActiveMissions() {
    await wait(150);
    const st = me();
    return { items: [...st.runs.values()].filter((r) => r.status === "ACTIVE").sort((a, b) => b.lastActive - a.lastActive).map(runSummary) };
  },
  async getUserMission(id) {
    await wait(150);
    const st = me();
    return runSummary(st.runs.get(id) ?? notFound());
  },
  async getMissionToday(id) {
    await wait();
    const st = me();
    const run = st.runs.get(id) ?? notFound();
    const sum = runSummary(run);
    const m = MISSIONS.find((x) => x.id === run.missionId)!;
    const dayNo = sum.today?.dayNumber ?? Math.min(m.durationDays, sum.daysCompleted);
    const day = run.days[Math.max(0, dayNo - 1)];
    const ids = day?.tasks.flatMap((t) => t.itemIds) ?? [];
    return { userMission: sum, day: sum.today, items: [...new Set(ids)].map((x) => itemSummary(st, itemById.get(x)!)), dayXp: 20 };
  },
  async abandonMission(id) {
    await wait(200);
    const st = me();
    const run = st.runs.get(id) ?? notFound();
    run.status = "ABANDONED";
    return runSummary(run);
  },
  async restartMission(id) {
    await wait(300);
    const st = me();
    const old = st.runs.get(id) ?? notFound();
    const m = MISSIONS.find((x) => x.id === old.missionId)!;
    if (old.status === "ACTIVE") old.status = "ABANDONED";
    const run = makeRun(m, Date.now(), 0);
    st.runs.set(run.id, run);
    return runSummary(run);
  },

  // ---- progress -------------------------------------------------------------------------------
  async getProgress() {
    await wait();
    const st = me();
    seedAttempts(st);
    const ps = [...st.progress.values()];
    const now = Date.now();
    const heatmap = Array.from({ length: 105 }, (_, k) => {
      const date = ymd(now - (104 - k) * DAY_MS);
      const intensity = st.heat.get(date) ?? 0;
      return { date, xp: intensity * 12, questions: intensity * 6, intensity };
    });
    const attempts = [...st.attempts.values()].filter((a) => a.result);
    const earned = BADGES.filter((b) => st.badges.has(b.code));
    return {
      xp: xpLevel(st.xp), streak: streakOf(st), goal: goalOf(st),
      totals: {
        itemsSeen: ps.length, learning: ps.filter((p) => p.status === "LEARNING").length, review: ps.filter((p) => p.status === "REVIEW").length,
        mastered: ps.filter((p) => p.status === "MASTERED").length, bookmarked: ps.filter((p) => p.bookmarked).length,
        dueNow: ps.filter((p) => p.dueAt != null && p.dueAt <= now).length, questionsAnswered: ps.reduce((a, p) => a + p.correct + p.wrong, 0),
        accuracy: (() => {
          const c = ps.reduce((a, p) => a + p.correct, 0);
          const t = ps.reduce((a, p) => a + p.correct + p.wrong, 0);
          return t ? Math.round((c / t) * 100) : 0;
        })(),
        practiceSessions: 46 + st.sessions.size, examsTaken: attempts.length, examsPassed: attempts.filter((a) => a.result?.passed).length,
        missionsCompleted: [...st.runs.values()].filter((r) => r.status === "COMPLETED").length, certificates: st.certs.size, activeDays: heatmap.filter((h) => h.intensity > 0).length,
      },
      heatmap,
      badges: { earned: earned.length, total: BADGES.length, recent: earned.slice(-4).map(({ id, code, nameEn, nameBn, icon }) => ({ id, code, nameEn, nameBn, icon })) },
      memberSince: st.user.createdAt,
    };
  },
  async getBadges() {
    await wait();
    const st = me();
    const items = BADGES.map((b, k) => ({
      id: b.id, code: b.code, nameEn: b.nameEn, nameBn: b.nameBn, icon: b.icon, descriptionEn: b.descriptionEn, descriptionBn: b.descriptionBn,
      earned: st.badges.has(b.code), earnedAt: st.badges.has(b.code) ? iso(Date.now() - (k + 1) * 4 * DAY_MS) : null,
    }));
    return { items, earned: items.filter((b) => b.earned).length, total: items.length };
  },

  // ---- certificates ---------------------------------------------------------------------------
  async getCertificates() {
    await wait();
    return { items: [...me().certs.values()].sort((a, b) => b.issuedAt - a.issuedAt).map(certOut) };
  },
  async getCertificate(id) {
    await wait(150);
    const st = me();
    const c = st.certs.get(id) ?? [...st.certs.values()].find((x) => x.code === id) ?? notFound();
    return certOut(c);
  },
  async getShareLinks(id, tone = "professional") {
    await wait(120);
    const st = me();
    const c = st.certs.get(id) ?? notFound();
    const out = certOut(c);
    const input = { code: c.code, name: c.holderName, mission: out.missionTitle, track: out.shareTrack, days: c.daysTotal, items: c.items, accuracy: c.accuracy, issuedAt: new Date(c.issuedAt) };
    const caption = shareCaption(input, tone);
    return { tone, tones: shareTones, caption, ...shareLinks(input, caption), og: ogText(input) };
  },
  async logShare(id) {
    await wait(80);
    const c = me().certs.get(id) ?? notFound();
    c.shareCount++;
    return { id: nextId("shr"), shareCount: c.shareCount };
  },
  async updateCertificate(id, b) {
    await wait(150);
    const c = me().certs.get(id) ?? notFound();
    if (b.isPublic !== undefined) c.isPublic = b.isPublic;
    if (b.holderName) c.holderName = b.holderName;
    return certOut(c);
  },
};
