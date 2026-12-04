/**
 * API types. Everything comes from the shared contract (`@phrase/shared/api`, packages/shared/src/api);
 * only the Better Auth shapes (not part of the v1 contract) are declared here.
 */
export type * from "@phrase/shared/api";
import type { Difficulty, Lang, Track, Voice } from "@phrase/shared/api";

export interface AuthUser {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
}

/** Better Auth (bearer plugin): sign-in / sign-up return `{ token, user }` and a `set-auth-token` header. */
export interface AuthResult {
  token: string;
  user: AuthUser;
}

export interface SignUpBody {
  name: string;
  email: string;
  password: string;
  track?: Track;
  level?: Difficulty;
  dailyGoal?: number;
  uiLang?: Lang;
  voice?: Voice;
  timezone?: string;
  reminderEnabled?: boolean;
}

export interface SignInBody {
  email: string;
  password: string;
}
