# Build agents: who owns what

Several agents build this repo at the same time. This file is the contract between them. Read it fully before you touch anything, and read [PLAN.md](PLAN.md) (product, API list §7, core logic §6) and [VOICE.md](VOICE.md) (Bangla message voices).

## Layout and ports

| Path | What | Port | Owner |
|---|---|---|---|
| `apps/api` | Next.js 15, **route handlers only**: `/api/v1/*`, `/api/auth/*` (Better Auth), `/api/cron/*` | **4000** | API agent |
| `apps/web` | Next.js 15 learner web (responsive), `/admin`, public `/v/[code]` + `opengraph-image` | **3000** | Web agent |
| `apps/mobile` | Expo (Expo Router) app, **not** in the pnpm workspace (own `package.json` + lockfile, installed with `npm`) | 8081 | Mobile agent |
| `packages/db` | Prisma schema, migrations, seed, `prisma` client export (`@phrase/db`) | — | API agent |
| `packages/core` | Pure business logic, no I/O: srs, practice set, exam grading, mission schedule, xp/level/streak, certificate code (`@phrase/core`) | — | API agent |
| `packages/shared` | `say()` (copy.ts), share captions (share.ts), **API contract** `src/api/*` (`@phrase/shared`) | — | API agent writes `src/api`; nobody else edits `packages/shared` |
| `tests/` + `*.test.ts` | Vitest unit/integration, Playwright e2e | — | Test agent |
| `design/`, `docs/diagrams` | Mock-ups and diagrams. **Read-only** for build agents | — | — |

Rules:
- Edit only paths you own. If you need a change elsewhere, write it under "Requests" in your final report instead of making it.
- The web app calls the API through a Next.js rewrite: `apps/web/next.config` proxies `/api/:path*` → `http://localhost:4000/api/:path*`, so the browser sees one origin and Better Auth cookies just work.
- The mobile app calls `EXPO_PUBLIC_API_URL` (default `http://localhost:4000`) with `Authorization: Bearer <token>` (Better Auth bearer plugin).

## Installing packages (important)

Agents run in parallel and share one pnpm lockfile. **Never run `pnpm` directly in the workspace.** Use the mutex wrapper from the repo root:

```bash
scripts/pnpm-locked.sh --filter @phrase/web add @tanstack/react-query
scripts/pnpm-locked.sh install
```

`apps/mobile` is outside the workspace: run `npm install …` inside `apps/mobile` (no wrapper needed).

pnpm is v11: packages that need build scripts must be listed under `allowBuilds:` in `pnpm-workspace.yaml` (only the API agent edits that file; ask in your report if you need one added).

## Database

- Local Postgres 14 at `localhost:5432`, user `linkon`, no password.
- Dev DB `phrase_idioms`, test DB `phrase_idioms_test`. Both already have the `init` migration.
- URLs live in `packages/db/.env` and `packages/db/.env.test`. Apps get their own `.env.local` with the same `DATABASE_URL`.
- Prisma **v6** (do not upgrade to 7). Schema changes: API agent only, via `pnpm --filter @phrase/db exec prisma migrate dev --name <name>`, then apply to the test DB too.
- Seed (`pnpm db:seed`) creates real-looking content plus two local accounts:
  - learner `demo@phraseidioms.app` / `demo12345`
  - admin `admin@phraseidioms.app` / `admin12345`

## Redis, R2, email, push

Not available locally. Every adapter must have a working local fallback that is chosen when the env var is missing:
- `REDIS_URL` missing → in-memory rate limiter and leaderboard.
- `R2_*` missing → files written under `apps/api/.storage/` and served by a dev route.
- `RESEND_API_KEY` missing → emails (password reset link) are printed to the API console.
- Expo push → logged only.

## API contract (`packages/shared/src/api`)

The API agent writes this **first**, before the route handlers:
- `paths.ts` — every endpoint from PLAN §7 as a typed path builder.
- `schemas.ts` — zod schemas for every request body and response (`MeResponse`, `HomeResponse`, `ItemListResponse`, `PracticeSessionResponse`, …) and the inferred TS types.
- Enums are the Prisma ones as string unions (`Track = "ENGLISH" | "BANGLA" | "MIXED"`, etc.). Note: `share.ts` uses its own short `EN | BN | MIX`; map between them in one helper.
- Response envelope: success → the JSON body itself; error → `{ error: { code: string, message: string, messageKey?: MessageKey } }` with a proper HTTP status. `messageKey` lets clients show the `say()` text in the user's voice.
- Pagination: `{ items, nextCursor }`.

Web and mobile import types from `@phrase/shared/api` when it exists. Until then they write local types in their own `lib/api/types.ts` that mirror PLAN §7, and the binding agent reconciles them later.

## How clients get data (web + mobile)

All network access goes through **one module per app** (`apps/web/lib/api/`, `apps/mobile/lib/api/`):
- one function per endpoint (`getHome()`, `startPractice(body)`, …);
- a `mock` implementation with realistic data (real idioms, Bangla meanings), selected by `NEXT_PUBLIC_USE_MOCKS=1` / `EXPO_PUBLIC_USE_MOCKS=1`;
- a `http` implementation that calls the real API (may be a stub at first);
- screens use TanStack Query hooks built on these functions, never `fetch` directly.

This lets the UI be finished before the API, and the binding agent then only has to switch the implementation and fix the shapes.

## Design

- Screens to build: `design/html/*.html` (open any file; `index.html` is the gallery) and PNGs in `design/screenshots/<flow>/`. The draw.io file `docs/diagrams/app-screens.drawio` shows the order of screens in each flow.
- Tokens and components: `design/src/app.css` (colours, radii, iOS grouped look, pill buttons, glyph tiles, keyframes). Port the tokens, don't invent new ones.
- The certificate art is `design/src/cert.py` (HTML generator), and the rendered certificate is in `design/html/35-certificate.html`.
- Mobile + web learner UI is **Bangla** (`uiLang = BN` default, EN available). App messages come from `say()` in `@phrase/shared/copy` with the user's voice. Learning content, the certificate, the share caption and the public verify pages are **English/never translated**.
- Respect Reduce Motion: animations rest on their final frame.

## Running everything

```bash
pnpm dev:api        # http://localhost:4000
pnpm dev:web        # http://localhost:3000
cd apps/mobile && npx expo start   # or: npx expo start --web
```

## Status board

Kept by the orchestrator from each agent's final report (agents: don't edit this file; put status and requests in your report).

- **Foundation** (orchestrator): workspace, `@phrase/db` client, dev + test DBs migrated, `scripts/pnpm-locked.sh`.
- **API** ✅ every endpoint in PLAN §7 (+ health, XP leaderboard, admin stats/badges/revoke, cron, `/api/files`), 70/70 curl smoke. Contract in `packages/shared/src/api` (`import { … } from "@phrase/shared/api"`). Migration `better_auth_fields`. Seed: 55 EN + 47 BN items, 469 questions, 3 exams, 6 missions, 12 badges; demo cert `PI-NPYM-58`. Gaps: certificate PDF/PNG not rendered (`pdfUrl`/`imageUrl` null), in-memory rate limit only. Deviations: verify unknown code → 404 `{state:"not_found"}`; exam attempt 201 new / 200 resume; `:id` params accept slug or id (certificates also code); admin DELETE → 409 when in use.
- **Web** ✅ 47 routes (learner, certificate + share, `/v/[code]` + og image, `/admin` A1–A7), `tsc` + `next build` pass with mocks, no horizontal scroll at 390/1440. `lib/api/{index,types,http,hooks}.ts` + `lib/api/mock/*`; types from `@phrase/shared/api`. Gaps: no admin create for exams/missions (no API), PDF → print dialog, dark mode, day-complete still shows tab bar.
- **Mobile** ✅ Expo SDK 58 / RN 0.88, Expo Router, every learner route incl. certificate share (35–35d), `tsc` + `expo export` iOS/Android pass. `lib/api/{client,http,mock,hooks}.ts`, bearer token in SecureStore; types from `@phrase/shared/api`. Visual check vs. design done only for profile/badges/settings/voice. Gaps: Google sign-in stub, profile opens from Home avatar (not a tab).
- **Tests** ✅ Vitest, 18 files / 216 tests (unit: core, shared, schemas · API integration on `phrase_idioms_test`, port 4100). See `tests/README.md`.
- **Binding** ✅ web + mobile on the real API (mocks still behind `*_USE_MOCKS=1`). Migration `binding_additions` (reminder prefs on User, `Exam.isWeekly`). Added `DELETE /me`, Category learned/mastered counts, `ExamSummary.weekly/endsAt/participants` (participants now on every summary), verify `coveredTopics`/`memberSince`, `exp://` trusted origin. E2E: web 37/37, mobile (Expo web) 13/13 → `pnpm test:e2e:web` / `test:e2e:mobile`. Builds: api + web `next build`, mobile `expo export --platform ios`.
- **Still open / v2:** certificate PDF + PNG rendering, Redis/R2/Resend/Expo push adapters (local fallbacks only), Google sign-in, reminder push sender, weekly toggle in the admin exam builder, native-device testing (no simulator here).
- **API requests from web + mobile** (all done by the binding agent except PDF): `Category` learned + mastered counts; weekly flag + endsAt + participants on `ExamSummary`; `DELETE /me`; reminder prefs on `Me`; admin create for exams/missions; `coveredTopics`/`memberSince` on verify; `uiLang` at sign-up; Better Auth `redirectTo phraseidioms://reset-password` + trusted origin; confirm cookies through the web `/api` rewrite.
