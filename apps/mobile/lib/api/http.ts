/**
 * Real API client: EXPO_PUBLIC_API_URL (default http://localhost:4000) + `Authorization: Bearer <token>`.
 * Paths come from the shared contract (packages/shared/src/api/paths.ts).
 */
import { paths } from "@phrase/shared/api";
import Constants from "expo-constants";
import * as Linking from "expo-linking";
import { Platform } from "react-native";
import type { Api } from "./client";
import { ApiError, OfflineError } from "./errors";
import type * as T from "./types";
import { getToken, notifyUnauthorized } from "./token";

/**
 * On a real phone, "localhost" is the phone itself, so sign-up/login can't reach the API.
 * In development we swap localhost for the IP of the Expo dev server (Constants.expoConfig.hostUri),
 * which is the same Mac that runs the API. An explicit non-localhost EXPO_PUBLIC_API_URL always wins.
 */
function resolveApiUrl(): string {
  const configured = (process.env.EXPO_PUBLIC_API_URL || "http://localhost:4000").replace(/\/$/, "");
  if (Platform.OS === "web") return configured;
  if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(configured)) return configured;
  const hostUri: string | undefined =
    Constants.expoConfig?.hostUri ?? (Constants as unknown as { expoGoConfig?: { debuggerHost?: string } }).expoGoConfig?.debuggerHost;
  const host = hostUri?.split(":")[0];
  if (!host || host === "localhost" || host === "127.0.0.1") {
    return Platform.OS === "android" ? configured.replace(/localhost|127\.0\.0\.1/, "10.0.2.2") : configured;
  }
  return configured.replace(/localhost|127\.0\.0\.1/, host);
}

export const API_URL = resolveApiUrl();
if (__DEV__) console.log(`[api] using ${API_URL}`);

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

async function request<R>(method: Method, path: string, body?: unknown, opts: { auth?: boolean; raw?: boolean } = {}): Promise<R> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (Platform.OS !== "web") headers.Origin = "phraseidioms://app";
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = getToken();
  if (token && opts.auth !== false) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(API_URL + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new OfflineError();
  }

  const text = await res.text();
  let json: any = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }

  if (!res.ok) {
    const err = json?.error;
    // Better Auth errors look like { code, message } (no envelope)
    const code: string = err?.code ?? json?.code ?? (res.status === 401 ? "UNAUTHORIZED" : "HTTP_" + res.status);
    const message: string = err?.message ?? json?.message ?? res.statusText;
    if (res.status === 401 && token && opts.auth !== false) notifyUnauthorized();
    throw new ApiError({ status: res.status, code, message, messageKey: err?.messageKey, vars: err?.vars });
  }

  if (opts.raw) return { json, headers: res.headers } as R;
  return json as R;
}

const get = <R>(p: string) => request<R>("GET", p);
const post = <R>(p: string, b: unknown = {}) => request<R>("POST", p, b);

/** Map Better Auth error codes to say() keys. */
function authError(e: unknown): never {
  if (e instanceof ApiError && !e.messageKey) {
    const c = e.code.toUpperCase();
    if (c.includes("INVALID_EMAIL_OR_PASSWORD") || c.includes("INVALID_PASSWORD")) e.messageKey = "auth.login_failed";
    else if (c.includes("USER_ALREADY_EXISTS") || c.includes("ALREADY")) e.messageKey = "auth.email_taken";
    else if (c.includes("PASSWORD_TOO_SHORT") || c.includes("PASSWORD_TOO_LONG")) e.messageKey = "auth.password_weak";
    else if (c.includes("INVALID_EMAIL")) e.messageKey = "auth.email_invalid";
    else if (c.includes("INVALID_TOKEN")) e.messageKey = "auth.reset_expired";
    else if (e.status === 429) e.messageKey = "auth.too_many_tries";
  }
  throw e;
}

async function authCall(path: string, body: unknown): Promise<T.AuthResult> {
  try {
    const { json, headers } = await request<{ json: any; headers: Headers }>("POST", path, body, { auth: false, raw: true });
    const token: string | undefined = headers.get("set-auth-token") ?? json?.token ?? undefined;
    if (!token) throw new ApiError({ status: 500, code: "NO_TOKEN", message: "No bearer token in auth response" });
    return { token, user: json.user };
  } catch (e) {
    authError(e);
  }
}

export const httpApi: Api = {
  signUp: (b) => authCall(paths.auth.signUpEmail(), b),
  signIn: (b) => authCall(paths.auth.signInEmail(), b),
  async signOut() {
    await post(paths.auth.signOut()).catch(() => undefined);
  },
  async getSession() {
    const r = await get<{ session: { token: string }; user: T.AuthUser } | null>(paths.auth.session());
    if (!r?.user) return null;
    return { token: r.session?.token ?? getToken() ?? "", user: r.user };
  },
  async requestPasswordReset(email) {
    // phraseidioms://reset-password in a build, exp://…/--/reset-password in Expo Go, http://…/reset-password on web.
    // Better Auth checks it against trustedOrigins (phraseidioms://, exp://, the dev web origins).
    const redirectTo = Linking.createURL("reset-password");
    await request("POST", paths.auth.forgetPassword(), { email, redirectTo }, { auth: false }).catch(authError);
  },
  async resetPassword(token, newPassword) {
    await request("POST", paths.auth.resetPassword(), { token, newPassword }, { auth: false }).catch(authError);
  },

  getMe: () => get(paths.me()),
  updateMe: (b) => request("PATCH", paths.me(), b),
  async deleteMe() {
    await request("DELETE", paths.me());
  },
  registerPushToken: (b) => post(paths.pushTokens(), b),

  getHome: () => get(paths.home()),

  getCategories: (q) => get(paths.categories(q)),
  getItems: (q) => get(paths.items(q as Parameters<typeof paths.items>[0])),
  getItem: (slug) => get(paths.item(slug)),
  bookmarkItem: (id, b = {}) => post(paths.itemBookmark(id), b),
  markLearned: (id, b = {}) => post(paths.itemLearned(id), b),

  startPractice: (b) => post(paths.practiceSessions(), b),
  answerPractice: (id, b) => post(paths.practiceAnswers(id), b),
  finishPractice: (id) => post(paths.practiceFinish(id)),

  getExams: (q) => get(paths.exams(q)),
  getExam: (slug) => get(paths.exam(slug)),
  startExamAttempt: (examId) => post(paths.examAttempts(examId)),
  saveExamAnswers: (id, b) => request("PUT", paths.examAttemptAnswers(id), b),
  submitExamAttempt: (id) => post(paths.examAttemptSubmit(id)),
  getExamAttempt: (id) => get(paths.examAttempt(id)),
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
  updateCertificate: (id, b) => request("PATCH", paths.certificate(id), b),
};
