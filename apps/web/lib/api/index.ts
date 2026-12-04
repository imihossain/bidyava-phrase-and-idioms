/**
 * The one data entry point for the web app. Screens use the hooks in ./hooks (TanStack Query) on top of `api`.
 *   NEXT_PUBLIC_USE_MOCKS=1 → in-memory mock (./mock), otherwise the real API (./http).
 */
import { httpApi } from "./http";
import { mockApi } from "./mock";
import type { Api } from "./types";

export const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === "1";
export const api: Api = USE_MOCKS ? mockApi : httpApi;
export { ApiError, errorKey } from "./errors";
export type * from "./types";
