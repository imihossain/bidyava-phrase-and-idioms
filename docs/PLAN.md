# Phrase & Idioms — Project Plan

A web + mobile app where people learn and practice **phrases & idioms** in **English**, **Bangla (বাগধারা / প্রবাদ)**, or **both mixed**. They can sit **free exams** and join **7-day / 15-day missions**.

| File | What it is |
|---|---|
| [docs/PLAN.md](PLAN.md) | This plan |
| [packages/db/prisma/schema.prisma](../packages/db/prisma/schema.prisma) | Database schema (validated with Prisma 6) |
| [docs/diagrams/database-erd.drawio](diagrams/database-erd.drawio) | Page 1: domain overview · Page 2: full ERD (30 tables) |
| [docs/diagrams/app-flow.drawio](diagrams/app-flow.drawio) | Architecture, user flow, practice, exam, mission, admin (6 pages) |
| [docs/diagrams/generate.py](diagrams/generate.py) | Regenerates both diagrams. The ERD is read from `schema.prisma`, so run `python3 docs/diagrams/generate.py` after every schema change |

Open the `.drawio` files at <https://app.diagrams.net>, in the draw.io desktop app, or with the VS Code extension `hediet.vscode-drawio`.

---

## 1. Product summary

| | |
|---|---|
| **Who** | Students (SSC/HSC/admission/BCS/IELTS prep), job seekers, anyone improving English or Bangla |
| **Core loop** | Learn an item → practice it (spaced repetition) → test with exams → stay consistent with missions & streaks |
| **Price** | Everything free in v1. `Exam.isFree` is kept so premium content can be added later without a migration |
| **Platforms** | Web (Next.js), Android + iOS (Expo), Admin panel (Next.js `/admin`) |

## 2. Learning tracks

The track is chosen during onboarding and can be changed at any time in Settings. A single practice session, exam or mission can also carry its own track.

| Track | Content shown | Notes |
|---|---|---|
| `ENGLISH` | Only `Item.lang = EN` (English idioms & phrases) | Meanings shown in Bangla + English |
| `BANGLA` | Only `Item.lang = BN` (বাগধারা, প্রবাদ, phrases) | Meanings shown in Bangla + English |
| `MIXED` | EN + BN interleaved, about 50/50 | Cross-language equivalents (`ItemEquivalent`) are shown side by side, e.g. *"Carry coals to Newcastle" ⇄ "তেলা মাথায় তেল দেওয়া"* |

The **UI language** (`User.uiLang`, BN/EN) is separate from the track. In the Bangla UI, app messages (right/wrong, errors, account, streak, missions) use the learner's **voice** (`User.voice`): shuddho, ঢাকাইয়া, চাটগাঁইয়া, সিলেটি, or a mix (default). Learning content is never in dialect. Rules: [VOICE.md](VOICE.md).

## 3. Features

### MVP (v1)
- **Onboarding**: intro slides → choose track → choose level + daily goal → sign up / log in (Google, or email + password) → welcome
- **Library**: categories → items filtered by track; item detail with text, meaning (BN + EN), examples, origin, audio, equivalent idiom; bookmark / mark as learned
- **Practice**: flashcards, quiz (MCQ meaning, MCQ reverse, fill-in-the-blank, true/false, match), review of due items (SM-2 spaced repetition)
- **Exams (free)**: timed, server-graded, review answers with explanations, per-exam leaderboard, retake
- **Missions**: 7-day and 15-day challenges per track; daily tasks (learn N → practice → quiz → final exam); day unlocks at midnight in the user's time zone; grace days for missed days; badge + certificate on completion; certificate can be shared to LinkedIn / Facebook with a ready English caption, and anyone can verify it at a public link
- **Progress**: XP, level, daily streak, activity heatmap, mastered count, badges, certificates
- **Notifications**: daily reminder, "Day X is ready", streak at risk
- **Admin**: categories/items CRUD, bulk CSV import, question bank (auto-generate + manual), exam builder, mission builder, publish workflow, basic analytics

### Later (v2+)
Guest mode · streak freeze · friends & weekly league · AI explanations / "use it in a sentence" checked by an LLM · offline packs · speaking practice (speech-to-text) · premium mission packs

## 4. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Web + backend | **Next.js 15 (App Router)**, TypeScript | One server for web, admin and the mobile API |
| Mobile app | **Expo (React Native)** + Expo Router | Real native app with store presence, push, offline cache. Shares types, zod schemas and logic with web |
| API | Next.js Route Handlers under `/api/v1`, validated with **Zod** | Mobile needs a plain REST API. Web pages can use Server Components / Server Actions that call the same service layer |
| DB | **PostgreSQL** (Neon or Supabase) + **Prisma** | Relational data with plenty of joins (progress, missions) |
| Auth | **Better Auth**: Google + **email & password** (scrypt hash, min 8 chars), password reset by emailed link (1 h); cookie sessions on web, bearer tokens on mobile. No OTP. | Works with both Next.js and Expo; the schema already includes its tables |
| Cache / leaderboard | **Redis (Upstash)** | Sorted sets for leaderboards, rate limiting, cached item lists |
| Files | **Cloudflare R2** (S3 API) | Audio, images, certificate PDFs; uploads through presigned URLs |
| Jobs | **Vercel Cron** (or Inngest) | Hourly mission unlock / missed-day check, streak reset, reminders |
| Push / Email | **Expo Push** (FCM/APNs) · **Resend** | |
| UI | Tailwind + shadcn/ui (web), NativeWind (mobile) | Same styling language on both platforms |
| State / data | TanStack Query (web & mobile) | Caching, optimistic updates for answers |
| Fonts | Hind Siliguri / Noto Sans Bengali + Inter | Proper Bangla rendering |

> **If the app must also be Next.js only:** ship the web app as an installable PWA first and wrap it with Capacitor for the stores. This is faster to build, but iOS push and offline support are weaker. I recommend Expo; the decision is listed in §10.

### Monorepo layout (Turborepo + pnpm)

```
phare-of-idioms/
├─ apps/
│  ├─ web/                 # Next.js: learner web, /admin, /api/v1, cron routes
│  │  └─ app/
│  │     ├─ (marketing)/   # landing page, public certificate page /v/[code] (+ opengraph-image, pdf)
│  │     ├─ (learner)/     # home, library, practice, exams, missions, profile
│  │     ├─ admin/         # admin panel (role-guarded)
│  │     └─ api/
│  │        ├─ auth/[...all]/
│  │        ├─ v1/…        # REST for mobile (and web client calls)
│  │        └─ cron/…      # protected by CRON_SECRET
│  └─ mobile/              # Expo app (Expo Router)
├─ packages/
│  ├─ db/                  # prisma/schema.prisma, migrations, seed, Prisma client
│  ├─ core/                # business logic: srs.ts, practice.ts, exam.ts, mission.ts, xp.ts
│  ├─ shared/              # zod schemas, API types, enums, i18n (bn/en), copy/messages.json + say() — see VOICE.md
│  └─ config/              # eslint, tsconfig, tailwind preset
└─ docs/                   # this plan + diagrams
```

## 5. Database

30 tables in 6 domains. See the ERD (page 1 is the overview, page 2 has every column).

| Domain | Tables |
|---|---|
| Auth & User | `User`, `Session`, `Account`, `Verification`, `PushToken` |
| Content | `Category`, `Item`, `ItemExample`, `ItemEquivalent`, `Question`, `QuestionOption` |
| Practice & Progress | `UserItemProgress`, `PracticeSession`, `PracticeAnswer`, `DailyActivity`, `XpEvent` |
| Exam | `Exam`, `ExamQuestion`, `ExamAttempt`, `ExamAnswer` |
| Mission | `Mission`, `MissionDay`, `MissionTask`, `MissionTaskItem`, `UserMission`, `UserMissionDay`, `UserMissionTask` |
| Gamification | `Badge`, `UserBadge`, `Certificate` (snapshot of name, mission, stats), `CertificateShare` |

Key design decisions:
- **One `Item` table for both languages.** `lang` says which language the idiom is in, and every item has `meaningEn` and `meaningBn`. Track filtering is a single `WHERE lang IN (...)` on the index `@@index([lang, status, difficulty])`.
- **Template vs. run** for missions. `Mission → MissionDay → MissionTask` is what admins build. `UserMission → UserMissionDay → UserMissionTask` is one user's progress through it. Editing a template later doesn't corrupt running missions.
- **`UserItemProgress`** holds the SM-2 state per user per item. `@@index([userId, dueAt])` makes "what's due today" a cheap query.
- **`XpEvent` ledger + cached `User.xp`**: totals stay auditable, and leaderboards can be rebuilt.
- **`DailyActivity`** has one row per user per day, which drives streaks, the heatmap and the daily-goal check.
- **`ExamAttempt.expiresAt`** is set on the server, so the timer can't be tampered with from the client.
- **`ContentStatus`** (DRAFT/PUBLISHED/ARCHIVED) on all content; learners only ever see PUBLISHED.

## 6. Core logic

### 6.1 Spaced repetition (SM-2, simplified) — `packages/core/srs.ts`
- Answer quality: wrong = 1, hard = 3, good = 4, easy = 5 (in a quiz: correct and fast = 5, correct = 4, wrong = 1)
- `q < 3` → `repetitions = 0`, `interval = 1 day`, `status = LEARNING`
- otherwise `interval = 1 → 3 → round(interval × ease)`, `repetitions++`
- `ease = max(1.3, ease + 0.1 − (5−q)(0.08 + (5−q)·0.02))`
- `status = MASTERED` once `repetitions ≥ 5` and `interval ≥ 21 days`
- **Practice set builder**: due items (`dueAt ≤ now`) first, then new items until `dailyGoal` is reached. For MIXED, alternate EN/BN.
- **Practice level** (Flashcards and Quiz only; the user picks it on a sheet before each session, and the last pick is saved in `User.practiceLevel`):

| Level | Items | Options | Help | Timer | XP / correct |
|---|---|---|---|---|---|
| সহজ · EASY | BEGINNER | 3 | Bangla hint always shown | none | +1 |
| মাঝারি · MEDIUM (default) | BEGINNER + INTERMEDIATE | 4 | hint after a wrong answer | none | +2 |
| কঠিন · HARD | INTERMEDIATE + ADVANCED | 4, close distractors | no hints; more FILL_BLANK / MCQ_REVERSE | 20 s per question | +3 |

  Review mode has no level: it always takes the due items. Mission tasks use the mission's own difficulty.

### 6.2 Question generation — admin "auto-generate"
| Type | Prompt | Correct | Distractors |
|---|---|---|---|
| MCQ_MEANING | item text | its meaning | 3 meanings from same `lang` + category + difficulty |
| MCQ_REVERSE | meaning | item text | 3 other items' text |
| FILL_BLANK | example sentence with the idiom blanked out | item text | — (text match, normalised) |
| TRUE_FALSE | "‘X’ means Y" | true/false | — |
| MATCH | 4 items + 4 meanings | `matchKey` pairs | — |

Generated questions are saved as DRAFT, so an editor reviews them before publishing.

### 6.3 Exam engine
1. `POST /exams/:id/attempts`: if an `IN_PROGRESS` attempt exists, resume it (or auto-grade it if expired). Otherwise check `maxAttempts`, create the attempt with `expiresAt = now + durationMin`, and return questions **without** `isCorrect`.
2. Each answer is upserted to `ExamAnswer`. Answers arriving after `expiresAt` are rejected.
3. On submit or expiry, the server grades, sets `score`, `percentage`, `passed`, writes XP, and does `ZADD` on the Redis leaderboard (`exam:{id}` → best score, ties broken by time).
4. Expired-but-unsubmitted attempts are auto-graded by the hourly job.

### 6.4 Mission engine
- **Join**: create `UserMission`, N `UserMissionDay` rows (day 1 `AVAILABLE`, the rest `LOCKED`, `unlocksOn = startDate + (n−1)` in the user's time zone), and the `UserMissionTask` rows.
- **Task progress** comes from practice/exam results. When a practice session carries `userMissionTaskId`, its correct answers add to `progress`. Reaching `targetCount` sets `completed = true`.
- **All tasks done** → day `COMPLETED`, day XP. **Last day done** → mission `COMPLETED`, mission XP, badge, certificate (PDF + social card in R2, public page at `/v/{code}`; see 6.6).
- **Hourly cron**, for users whose local time just passed 00:00:
  - yesterday's day not completed → mark it `MISSED` and increment `missedDays`
  - `missedDays > graceDays` → `FAILED` + "Restart?" push
  - otherwise unlock today's day (missed days stay playable as catch-up) and push "Day X is ready"
- Defaults: 7-day missions get `graceDays = 1`, 15-day missions get `graceDays = 2`.
- Example 7-day EN mission: Days 1–6 are "learn 5 idioms → practice 10 q → quiz 5 q"; Day 7 is "review all 30 + final mini-exam (pass ≥ 60%)". A 15-day mission is 3 blocks of 5 days with a mini-exam after each block.

### 6.5 XP, level, streak
| Event | XP |
|---|---|
| Correct practice answer | +1 easy · +2 medium · +3 hard (review: +2) |
| Finish a practice session | +5 |
| Exam | +⌊score% / 10⌋, +20 if passed (first pass only) |
| Mission day complete | +20 (`MissionDay.xpReward`) |
| Mission complete | +200 (7-day) / +500 (15-day) |
| Every 7-day streak | +50 |

- `level = ⌊√(xp / 100)⌋ + 1`
- **Streak**: a day counts when `DailyActivity.questionsAnswered ≥ dailyGoal` or a mission day is completed. If the user misses a day, the streak resets (a streak freeze is a v2 feature). All dates use `User.timezone` (default `Asia/Dhaka`).

### 6.6 Certificates & sharing
- **Issue** (when a mission is completed, in the same transaction): the user confirms the name on the certificate (Latin script recommended for LinkedIn). The server saves a snapshot of `holderName`, `missionTitle`, `track` and `stats`, so later edits to the user or the mission never change an issued certificate. A queue job then renders the A4 PDF and the 1200×630 PNG to R2.
- **Code**: `PI-XXXX-XX`, Crockford base32 (no 0/O/1/I/L), random, `@unique`, retry on collision. It is printed on the certificate and encoded in the QR (the QR links to the verify URL).
- **Public page** `phraseidioms.app/v/{code}` (no login, server-rendered, `noindex`):
  | State | Shows |
  |---|---|
  | Valid | green "Valid certificate", name, mission, track, days, items, final exam score, issue date, ID, PDF, view count |
  | Private (`isPublic = false`) | "Valid certificate" + mission and date only, no name or stats |
  | Revoked (`revokedAt`) | red banner with date and reason |
  | Not found | message from `certificate.not_found` + box to check another ID |
  Rate limit 60 / min per IP (Redis). `views` goes up once per IP per day; bots and the owner are not counted.
- **Link preview**: `app/v/[code]/opengraph-image.tsx` (`next/og`) draws the social card: "🎉 {first} earned a new certificate", name, mission, stats, the certificate and the seal. `og:title` = "{name} completed the {mission}". Check with LinkedIn Post Inspector and the Facebook Sharing Debugger before launch.
- **Caption**: English text from `packages/shared/copy/share.json` (3 tones: professional / proud / short) filled by `packages/shared/src/share.ts`. The app shows it in an editable box before sharing.
- **What each network allows** (re-check before release):
  | Button | Mobile app | Web | Caption |
  |---|---|---|---|
  | LinkedIn post | native share sheet → LinkedIn app | `linkedin.com/feed/?shareActive=true&text=` (undocumented; fallback `sharing/share-offsite/?url=`) | pre-filled ✓ |
  | LinkedIn "Add to profile" | opens the Add-to-Profile URL | same | fills name, organization, issue month/year, credential ID and URL in Licenses & certifications |
  | Facebook | Facebook share dialog (link) | `facebook.com/sharer/sharer.php?u=` | Facebook does not allow pre-filled post text → caption is copied to the clipboard and the app says "paste" (screen 35d) |
  | Copy link / More | clipboard / OS share sheet | clipboard / Web Share API | caption + link |
  Every tap is logged in `CertificateShare` (target, tone).
- **Fonts**: bundle Playfair Display + Great Vibes (OFL) for the PDF, the og image and the app, so the certificate looks the same everywhere.

## 7. API (v1)

All routes are under `/api/v1`. Web uses the session cookie; mobile uses `Authorization: Bearer`.

| Area | Endpoints |
|---|---|
| Auth | `/api/auth/*` (Better Auth: Google, email + password sign-up / sign-in, forgot-password → reset link, session). Login attempts are rate-limited in Redis (5 per 15 min per email + IP) |
| Me | `GET /me` · `PATCH /me` (track, level, practiceLevel, dailyGoal, uiLang, voice, timezone) · `POST /push-tokens` |
| Home | `GET /home` (streak, today's goal, active mission, due count, suggested exam) |
| Library | `GET /categories` · `GET /items?track&category&difficulty&q&cursor` · `GET /items/:slug` · `POST /items/:id/bookmark` · `POST /items/:id/learned` |
| Practice | `POST /practice/sessions {mode, track, level, count}` → `{ sessionId, questions }` · `POST /practice/sessions/:id/answers` · `POST /practice/sessions/:id/finish` |
| Exams | `GET /exams?track&difficulty` · `GET /exams/:slug` · `POST /exams/:id/attempts` · `PUT /exam-attempts/:id/answers` · `POST /exam-attempts/:id/submit` · `GET /exam-attempts/:id` · `GET /exams/:id/leaderboard` |
| Missions | `GET /missions?track&duration` · `GET /missions/:slug` · `POST /missions/:id/join` · `GET /user-missions/active` · `GET /user-missions/:id/today` · `POST /user-missions/:id/abandon` · `POST /user-missions/:id/restart` |
| Progress | `GET /progress` (stats + heatmap) · `GET /badges` |
| Certificates | `GET /certificates` · `GET /certificates/:id` · `GET /certificates/:id/share-links?tone` → `{ caption, linkedinPost, linkedinAddToProfile, facebook, url }` · `POST /certificates/:id/shares {target, tone}` · `PATCH /certificates/:id {isPublic}` · `GET /certificates/verify/:code` (public, rate-limited) |
| Public web | `/v/[code]` (verify page) · `/v/[code]/opengraph-image` (1200×630 PNG) · `/v/[code]/pdf` (redirect to R2) |
| Admin | `/admin/*` CRUD for categories, items, import, questions (+ `/generate`), exams, missions, users; role `ADMIN`/`EDITOR` |
| Cron | `/api/cron/missions-hourly` · `/api/cron/streaks-daily` · `/api/cron/expire-attempts` (all protected by `CRON_SECRET`) |

## 8. Screens

**Learner (app + web):** Splash · Onboarding (3) · Track select · Level & goal · Sign up · Log in · Forgot / reset password · Welcome · Home · Categories · Item list · Item detail · Practice setup · Choose level (sheet) · Practice question · Practice summary · Exam list · Exam detail · Exam in progress · Exam result · Answer review · Leaderboard · Mission list · Mission detail · Today's mission · Mission complete · Certificate · Share sheet (caption + LinkedIn / Facebook) · Shared · Facebook paste hint · Profile/progress · Badges · Settings

**Public web (no login):** Certificate verify page (desktop + phone) · Not found / revoked / private states · Link preview image (og:image)

**Admin (web):** Dashboard · Categories · Items list/edit · Bulk import · Question bank · Question generator · Exam list/builder · Mission list/builder (days → tasks) · Badges · Users · Reports

## 9. Roadmap (2 developers, about 12 weeks)

| Phase | Weeks | Deliverable |
|---|---|---|
| 0. Setup | 1 | Monorepo, CI, Prisma + Postgres, Better Auth, design tokens, i18n (bn/en) |
| 1. Content & admin | 2–3 | Admin CRUD, CSV import, seed of ~300 EN idioms + ~300 BN বাগধারা with examples |
| 2. Library & onboarding | 3–4 | Web: onboarding, track selection, library, item detail, bookmarks |
| 3. Practice | 5–6 | Practice engine, SM-2, question generator, XP / streak / DailyActivity |
| 4. Exams | 7 | Exam builder, timed attempts, grading, result + review, leaderboard |
| 5. Missions | 8–9 | Mission builder, join/run flow, hourly cron, push, badges, certificate PDF |
| 6. Mobile app | 6–11 (parallel) | Expo app on the same `/api/v1`, push, offline cache of today's items |
| 7. QA & launch | 11–12 | Load test, analytics (PostHog), Play Store / App Store submission, web launch |

## 10. Decisions needed from you

1. **Mobile**: Expo native app (recommended), or a Next.js PWA wrapped with Capacitor?
2. **Content source**: who writes and checks the first ~600 items and their BN/EN meanings? Is there a book or list we can use (copyright)?
3. **Guest mode**: let people practice before signing up? It's good for conversion, but needs guest-to-account progress merging.
4. **Audio**: TTS (cheap, instant) or recorded voice (better Bangla pronunciation)?
5. **Mission failure**: restart from day 1, or "continue with penalty"? The current design is FAILED + restart.
6. **Leaderboard privacy**: show full names, or first name + initial?
