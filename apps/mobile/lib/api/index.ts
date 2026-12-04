/**
 * The one entry point for network access. Screens use the hooks in ./hooks, never fetch().
 * EXPO_PUBLIC_USE_MOCKS=1 (default) → in-memory mock; "0" → real API at EXPO_PUBLIC_API_URL.
 */
import type { Api } from "./client";
import { httpApi } from "./http";
import { mockApi } from "./mock";

export const USE_MOCKS = process.env.EXPO_PUBLIC_USE_MOCKS !== "0";
export const api: Api = USE_MOCKS ? mockApi : httpApi;

export { API_URL } from "./http";
export { restoreMockSession } from "./mock";
export { ApiError, OfflineError, errorKey } from "./errors";
export { getToken, setToken, setUnauthorizedHandler } from "./token";
export type { Api } from "./client";
export type * from "./types";
