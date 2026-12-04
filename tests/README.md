# Tests

Vitest 3, one root config (`vitest.config.ts`) with two projects.

| Command (repo root) | What runs |
|---|---|
| `pnpm test` | unit + api |
| `pnpm test:unit` | `packages/*/src/**/*.test.ts`, `apps/api/lib/**/*.test.ts`: pure logic, no DB or network |
| `pnpm test:api` | `tests/api/*.test.ts`: HTTP integration against the real API |
| `pnpm test:watch` | unit tests in watch mode |

## API integration tests

`tests/api/global-setup.ts` does three things:

1. Runs `prisma migrate deploy` and then the seed against **`phrase_idioms_test`**. The URL comes from `packages/db/.env.test`. The tests refuse any other database name.
2. Starts `next dev -p 4100` in `apps/api` with:
   - `DATABASE_URL` set to the test DB;
   - `CRON_SECRET=test-cron-secret`;
   - build output in `.next-test`, so it doesn't clash with a running `pnpm dev:api`.

   Server logs go to `tests/.logs/api-server.log`.
3. Kills the server when the run ends.

The setup is non-destructive: it never resets the database. Prisma blocks `migrate reset` when an AI agent runs it, and no test needs an empty database. Every file signs up its own users with unique emails and builds its own missions and items. For a clean slate, run `pnpm --filter @phrase/db migrate:test` yourself, then `pnpm test:api`.

### Environment knobs

| Variable | Effect |
|---|---|
| `API_TEST_URL=http://localhost:4100` | use a server you already started; nothing is spawned |
| `API_TEST_SKIP_RESET=1` | skip migrate + seed |
| `API_TEST_PORT` | port for the spawned server (default 4100) |

### Conventions

- Rate limits are in-memory and per IP. The helpers send a fresh `x-forwarded-for` for each session (`freshIp()`), so limits never leak between tests.
- Time travel is done in the test DB:
  - missions: `shiftRunBack()` moves `UserMissionDay.unlocksOn` and `UserMission.startedAt` back, then `cron("missions-hourly")`;
  - exams: set `ExamAttempt.expiresAt` in the past.
- `earnCertificate()` has an admin build a 2-day mission, which the learner then finishes for a real certificate.
- Correct and wrong answers are read from the DB (`correctAnswer()`, `wrongAnswer()`). The API never sends answer keys.

## E2E (skeleton)

`tests/e2e/` holds one skipped Playwright smoke test for `/v/[code]`. Playwright is not installed. The steps to enable it are in the file header.

## End-to-end flows (real UI → real API)

Headless Chrome via `playwright-core`. The checks read page text and network responses, not screenshots. They need the full stack running on the seeded **dev** DB (`pnpm db:seed`):

| Command | Needs | Checks |
|---|---|---|
| `pnpm test:e2e:web` | `pnpm dev:api` (4000) + `pnpm dev:web` (3000) | 37 steps: sign-up → onboarding saved → practice (XP) → library → weekly exam → mission join → demo certificate share → `/v/PI-NPYM-58` + og image → admin + learner blocked |
| `pnpm test:e2e:mobile` | API (4000) + `cd apps/mobile && npx expo start --web` (8081) | 13 steps: demo login with bearer token → home → quiz answer → certificate share sheet → LinkedIn share logged |

Set `CHROME_PATH` if Chrome is not in `/Applications`. These flows create users in the dev DB (`e2e…@` emails).
