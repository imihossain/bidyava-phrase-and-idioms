/**
 * Real API client. Browser: same-origin `/api/*` (next.config rewrites to the API on :4000, cookies ride along).
 * Server (RSC / route handlers, e.g. /v/[code]): absolute `API_ORIGIN`.
 */
import { paths } from "@phrase/shared/api";
import type { MessageKey } from "@phrase/shared/copy";
import { ApiError } from "./errors";
import type { Api, SessionUser } from "./types";

const BASE = typeof window === "undefined" ? (process.env.API_ORIGIN ?? "http://localhost:4000") : "";

async function req<T>(path: string, init: RequestInit & { json?: unknown; allow404?: boolean } = {}): Promise<T> {
  const { json, allow404, ...rest } = init;
  const headers = new Headers(rest.headers);
  if (json !== undefined) headers.set("content-type", "application/json");
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      credentials: "include",
      cache: "no-store",
      ...rest,
      headers,
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Network error", "error.offline");
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  const data = text ? safeJson(text) : undefined;
  if (!res.ok && !(allow404 && res.status === 404)) {
    const err = (data as { error?: { code?: string; message?: string; messageKey?: MessageKey; vars?: Record<string, string | number> } } | undefined)?.error;
    // Better Auth errors are `{ code, message }` at the top level.
    const top = data as { code?: string; message?: string } | undefined;
    throw new ApiError(res.status, err?.code ?? top?.code ?? String(res.status), err?.message ?? top?.message ?? res.statusText, err?.messageKey, err?.vars);
  }
  return data as T;
}

function safeJson(t: string): unknown {
  try { return JSON.parse(t); } catch { return t; }
}

const get = <T>(p: string) => req<T>(p);
const post = <T>(p: string, json: unknown = {}) => req<T>(p, { method: "POST", json });
const patch = <T>(p: string, json: unknown) => req<T>(p, { method: "PATCH", json });
const put = <T>(p: string, json: unknown) => req<T>(p, { method: "PUT", json });
const del = <T>(p: string) => req<T>(p, { method: "DELETE" });

type BaUser = { id: string; name: string | null; email: string; role?: SessionUser["role"]; image?: string | null };
const toSession = (u: BaUser): SessionUser => ({ id: u.id, name: u.name, email: u.email, role: u.role ?? "USER", image: u.image ?? null });

/** Better Auth sign-in error → app message keys. */
function mapAuthError(e: unknown): never {
  if (e instanceof ApiError && !e.messageKey) {
    if (e.status === 429) throw new ApiError(429, e.code, e.message, "auth.too_many_tries", e.vars ?? { min: 15 });
    if (e.code === "INVALID_EMAIL_OR_PASSWORD" || e.status === 401) throw new ApiError(401, e.code, e.message, "auth.login_failed", e.vars);
    if (e.code === "USER_ALREADY_EXISTS" || e.code?.includes("ALREADY_EXISTS")) throw new ApiError(422, e.code, e.message, "auth.email_taken");
    if (e.code === "PASSWORD_TOO_SHORT" || e.code === "PASSWORD_TOO_WEAK") throw new ApiError(400, e.code, e.message, "auth.password_weak");
    if (e.code === "INVALID_EMAIL") throw new ApiError(400, e.code, e.message, "auth.email_invalid");
    if (e.code === "INVALID_TOKEN") throw new ApiError(400, e.code, e.message, "auth.reset_expired");
  }
  throw e;
}

export const httpApi: Api = {
  async getSession() {
    const s = await req<{ user?: BaUser } | null>(paths.auth.session());
    return s?.user ? toSession(s.user) : null;
  },
  async signUp(b) {
    try { return toSession((await post<{ user: BaUser }>(paths.auth.signUpEmail(), b)).user); } catch (e) { mapAuthError(e); }
  },
  async signIn(b) {
    try { return toSession((await post<{ user: BaUser }>(paths.auth.signInEmail(), b)).user); } catch (e) { mapAuthError(e); }
  },
  async signOut() { await post(paths.auth.signOut()); },
  async signInSocial(provider, callbackURL) {
    try { const r = await post<{ url: string }>(paths.auth.signInSocial(), { provider, callbackURL }); return { url: r.url }; } catch (e) { mapAuthError(e); }
  },
  async requestPasswordReset(email, redirectTo) {
    try { await post(paths.auth.forgetPassword(), { email, redirectTo }); } catch (e) { mapAuthError(e); }
  },
  async resetPassword(token, newPassword) {
    try { await post(paths.auth.resetPassword(), { token, newPassword }); } catch (e) { mapAuthError(e); }
  },

  getMe: () => get(paths.me()),
  updateMe: (b) => patch(paths.me(), b),
  async deleteMe() { await del(paths.me()); },
  getHome: () => get(paths.home()),

  getCategories: (q) => get(paths.categories(q)),
  getItems: (q) => get(paths.items(q)),
  getItem: (slug) => get(paths.item(slug)),
  bookmarkItem: (id, bookmarked) => post(paths.itemBookmark(id), bookmarked === undefined ? {} : { bookmarked }),
  markLearned: (id, learned) => post(paths.itemLearned(id), learned === undefined ? {} : { learned }),

  startPractice: (b) => post(paths.practiceSessions(), b),
  getPracticeSession: (id) => get(paths.practiceSession(id)),
  answerPractice: (id, b) => post(paths.practiceAnswers(id), b),
  finishPractice: (id) => post(paths.practiceFinish(id)),

  getExams: (q) => get(paths.exams(q)),
  getExam: (slug) => get(paths.exam(slug)),
  startExamAttempt: (examId) => post(paths.examAttempts(examId)),
  getExamAttempt: (id) => get(paths.examAttempt(id)),
  saveExamAnswers: (id, b) => put(paths.examAttemptAnswers(id), b),
  submitExamAttempt: (id) => post(paths.examAttemptSubmit(id)),
  getExamLeaderboard: (examId, q) => get(paths.examLeaderboard(examId, q)),
  getXpLeaderboard: (q) => get(paths.leaderboard(q)),

  getMissions: (q) => get(paths.missions(q)),
  getMission: (slug) => get(paths.mission(slug)),
  joinMission: (id) => post(paths.missionJoin(id)),
  getActiveMissions: () => get(paths.userMissionsActive()),
  getUserMission: (id) => get(paths.userMission(id)),
  getMissionToday: (id) => get(paths.userMissionToday(id)),
  abandonMission: (id) => post(paths.userMissionAbandon(id)),
  restartMission: (id) => post(paths.userMissionRestart(id)),

  getProgress: () => get(paths.progress()),
  getBadges: () => get(paths.badges()),

  getCertificates: () => get(paths.certificates()),
  getCertificate: (id) => get(paths.certificate(id)),
  getShareLinks: (id, tone) => get(paths.certificateShareLinks(id, { tone })),
  logShare: (id, b) => post(paths.certificateShares(id), b),
  updateCertificate: (id, b) => patch(paths.certificate(id), b),
  verifyCertificate: (code) => req(paths.certificateVerify(code), { allow404: true }),

  admin: {
    stats: () => get(paths.admin.stats()),
    categories: () => get(paths.admin.categories()),
    createCategory: (b) => post(paths.admin.categories(), b),
    updateCategory: (id, b) => patch(paths.admin.category(id), b),
    deleteCategory: (id) => del(paths.admin.category(id)),
    items: (q) => get(paths.admin.items(q)),
    item: (id) => get(paths.admin.item(id)),
    createItem: (b) => post(paths.admin.items(), b),
    updateItem: (id, b) => patch(paths.admin.item(id), b),
    deleteItem: (id) => del(paths.admin.item(id)),
    importItems: (b) => post(paths.admin.itemsImport(), b),
    questions: (q) => get(paths.admin.questions(q)),
    updateQuestion: (id, b) => patch(paths.admin.question(id), b),
    generateQuestions: (b) => post(paths.admin.questionsGenerate(), b),
    exams: (q) => get(paths.admin.exams(q)),
    exam: (id) => get(paths.admin.exam(id)),
    createExam: (b) => post(paths.admin.exams(), b),
    updateExam: (id, b) => patch(paths.admin.exam(id), b),
    missions: (q) => get(paths.admin.missions(q)),
    mission: (id) => get(paths.admin.mission(id)),
    createMission: (b) => post(paths.admin.missions(), b),
    updateMission: (id, b) => patch(paths.admin.mission(id), b),
    users: (q) => get(paths.admin.users(q)),
    updateUser: (id, b) => patch(paths.admin.user(id), b),
  },
};
