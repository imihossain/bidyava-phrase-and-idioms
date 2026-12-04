/**
 * Typed path builders for every endpoint in docs/PLAN.md §7 (plus a few additions marked "(+)").
 * Paths are relative to the API origin (web: same origin via rewrite; mobile: EXPO_PUBLIC_API_URL).
 *
 *   fetch(base + paths.items({ track: "ENGLISH", q: "moon" }))
 *   fetch(base + paths.practiceAnswer(sessionId), { method: "POST", body })
 */
export const API_PREFIX = "/api/v1";
export const AUTH_PREFIX = "/api/auth";

type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue>;

export function withQuery(path: string, query?: Query): string {
  if (!query) return path;
  const qs = Object.entries(query)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");
  return qs ? `${path}?${qs}` : path;
}

const v1 = (p: string) => `${API_PREFIX}${p}`;
const e = encodeURIComponent;

export const paths = {
  // Health (+)
  health: () => "/api/health",

  // Me
  me: () => v1("/me"), // GET, PATCH, DELETE (+ deletes the account)
  pushTokens: () => v1("/push-tokens"), // POST

  // Home
  home: () => v1("/home"), // GET

  // Library
  categories: (q?: { track?: string }) => withQuery(v1("/categories"), q), // GET
  items: (q?: { track?: string; category?: string; difficulty?: string; q?: string; cursor?: string; limit?: number; bookmarked?: "0" | "1"; status?: string }) =>
    withQuery(v1("/items"), q), // GET
  item: (slug: string) => v1(`/items/${e(slug)}`), // GET
  itemBookmark: (id: string) => v1(`/items/${e(id)}/bookmark`), // POST
  itemLearned: (id: string) => v1(`/items/${e(id)}/learned`), // POST

  // Practice
  practiceSessions: () => v1("/practice/sessions"), // POST
  practiceSession: (id: string) => v1(`/practice/sessions/${e(id)}`), // GET (+) resume
  practiceAnswers: (id: string) => v1(`/practice/sessions/${e(id)}/answers`), // POST
  practiceFinish: (id: string) => v1(`/practice/sessions/${e(id)}/finish`), // POST

  // Exams
  exams: (q?: { track?: string; difficulty?: string }) => withQuery(v1("/exams"), q), // GET
  exam: (slug: string) => v1(`/exams/${e(slug)}`), // GET
  examAttempts: (examId: string) => v1(`/exams/${e(examId)}/attempts`), // POST
  examLeaderboard: (examId: string, q?: { limit?: number }) => withQuery(v1(`/exams/${e(examId)}/leaderboard`), q), // GET
  examAttempt: (attemptId: string) => v1(`/exam-attempts/${e(attemptId)}`), // GET
  examAttemptAnswers: (attemptId: string) => v1(`/exam-attempts/${e(attemptId)}/answers`), // PUT
  examAttemptSubmit: (attemptId: string) => v1(`/exam-attempts/${e(attemptId)}/submit`), // POST
  leaderboard: (q?: { period?: "week" | "all"; limit?: number }) => withQuery(v1("/leaderboard"), q), // GET (+) XP board

  // Missions
  missions: (q?: { track?: string; duration?: number }) => withQuery(v1("/missions"), q), // GET
  mission: (slug: string) => v1(`/missions/${e(slug)}`), // GET
  missionJoin: (missionId: string) => v1(`/missions/${e(missionId)}/join`), // POST
  userMissionsActive: () => v1("/user-missions/active"), // GET
  userMission: (id: string) => v1(`/user-missions/${e(id)}`), // GET (+)
  userMissionToday: (id: string) => v1(`/user-missions/${e(id)}/today`), // GET
  userMissionAbandon: (id: string) => v1(`/user-missions/${e(id)}/abandon`), // POST
  userMissionRestart: (id: string) => v1(`/user-missions/${e(id)}/restart`), // POST

  // Progress
  progress: () => v1("/progress"), // GET
  badges: () => v1("/badges"), // GET

  // Certificates
  certificates: () => v1("/certificates"), // GET
  certificate: (id: string) => v1(`/certificates/${e(id)}`), // GET, PATCH
  certificateShareLinks: (id: string, q?: { tone?: string }) => withQuery(v1(`/certificates/${e(id)}/share-links`), q), // GET
  certificateShares: (id: string) => v1(`/certificates/${e(id)}/shares`), // POST
  certificateVerify: (code: string) => v1(`/certificates/verify/${e(code)}`), // GET (public)

  // Admin (ADMIN / EDITOR; users + role changes: ADMIN)
  admin: {
    stats: () => v1("/admin/stats"), // GET (+)
    categories: () => v1("/admin/categories"), // GET, POST
    category: (id: string) => v1(`/admin/categories/${e(id)}`), // GET, PATCH, DELETE
    items: (q?: { q?: string; status?: string; lang?: string; category?: string; difficulty?: string; cursor?: string; limit?: number }) =>
      withQuery(v1("/admin/items"), q), // GET, POST
    item: (id: string) => v1(`/admin/items/${e(id)}`), // GET, PATCH, DELETE
    itemsImport: () => v1("/admin/items/import"), // POST (JSON {csv} or multipart file)
    questions: (q?: { q?: string; status?: string; itemId?: string; type?: string; lang?: string; difficulty?: string; cursor?: string; limit?: number }) =>
      withQuery(v1("/admin/questions"), q), // GET, POST
    question: (id: string) => v1(`/admin/questions/${e(id)}`), // GET, PATCH, DELETE
    questionsGenerate: () => v1("/admin/questions/generate"), // POST
    exams: (q?: { q?: string; status?: string; cursor?: string; limit?: number }) => withQuery(v1("/admin/exams"), q), // GET, POST
    exam: (id: string) => v1(`/admin/exams/${e(id)}`), // GET, PATCH, DELETE
    missions: (q?: { q?: string; status?: string; cursor?: string; limit?: number }) => withQuery(v1("/admin/missions"), q), // GET, POST
    mission: (id: string) => v1(`/admin/missions/${e(id)}`), // GET, PATCH, DELETE
    badges: () => v1("/admin/badges"), // GET, POST (+)
    badge: (id: string) => v1(`/admin/badges/${e(id)}`), // PATCH, DELETE (+)
    users: (q?: { q?: string; role?: string; cursor?: string; limit?: number }) => withQuery(v1("/admin/users"), q), // GET
    user: (id: string) => v1(`/admin/users/${e(id)}`), // GET, PATCH
    certificate: (id: string) => v1(`/admin/certificates/${e(id)}`), // PATCH (+) revoke
  },

  // Better Auth (handled by better-auth; listed for convenience)
  auth: {
    signUpEmail: () => `${AUTH_PREFIX}/sign-up/email`, // POST { email, password, name, track? (alias of preferredTrack), level?, dailyGoal?, uiLang?, voice?, timezone?, reminderEnabled?, reminderTime? }
    signInEmail: () => `${AUTH_PREFIX}/sign-in/email`, // POST { email, password } → { token, user } + cookie + `set-auth-token` header
    signInSocial: () => `${AUTH_PREFIX}/sign-in/social`, // POST { provider: "google", callbackURL }
    signOut: () => `${AUTH_PREFIX}/sign-out`, // POST
    session: () => `${AUTH_PREFIX}/get-session`, // GET
    forgetPassword: () => `${AUTH_PREFIX}/request-password-reset`, // POST { email, redirectTo }
    resetPassword: () => `${AUTH_PREFIX}/reset-password`, // POST { newPassword, token }
  },

  // Cron (Authorization: Bearer CRON_SECRET)
  cron: {
    missionsHourly: () => "/api/cron/missions-hourly",
    streaksDaily: () => "/api/cron/streaks-daily",
    expireAttempts: () => "/api/cron/expire-attempts",
  },
} as const;

export type Paths = typeof paths;
