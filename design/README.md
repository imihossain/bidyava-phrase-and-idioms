# Design — Phrase & Idioms

The screens are written as code (HTML + CSS + inline SVG). The look follows Apple's iOS patterns: grouped background, inset-grouped lists, Settings-style glyph tiles, pastel cards, pill buttons and a floating tab bar. Screenshots are taken with headless Chrome and placed step by step in draw.io.

## Folders

```
design/
├── src/
│   ├── app.css            # design tokens + every component + animation keyframes (mobile + admin)
│   ├── kit.py             # icons, glyph tiles (sym), level chips, status bar, top bar, tab bar, tags, ring, logo
│   ├── anim.py            # animated SVG illustrations: flame, bell, check/x badge, trophy, envelope, padlock, key, gauge, confetti…
│   ├── system.py          # 00 — design-system sheet
│   ├── voice_sheet.py     # 00b — voice & tone sheet (every message in every voice)
│   ├── screens_a.py       # 01–06, 09–20  onboarding, home, learn, practice (13b = level picker)
│   ├── screens_auth.py    # 07–08  sign up, log in, wrong password, forgot / reset password, welcome
│   ├── screens_b.py       # 21–36  exams, missions (32 complete), profile, settings
│   ├── screens_c.py       # 36b, 37 — message style, offline
│   ├── copy_deck.py       # say() — reads packages/shared/copy/messages.json (same file as the app)
│   ├── bn.py              # Bangla UI: English mock-up text → Bangla, voice per screen
│   ├── screens_admin.py   # A1–A7  admin panel (web, 1440×900)
│   ├── cert.py            # certificate art (A4, 1123×794) + 1200×630 social card: seal, guilloche, QR stand-in, signature
│   ├── screens_cert.py    # 35–35d certificate + share flow · W1–W3 public verify page · S1 og:image
│   └── build.py           # html → screenshots → docs/diagrams/app-screens.drawio
├── html/                  # generated HTML, one file per screen; index.html = gallery with live animations
├── screenshots/           # PNG @2x, one folder per flow
│   ├── 00-design-system/     00, 00b
│   ├── 01-onboarding-auth/   01–08 (07–07f auth)
│   ├── 02-home-learn/        09–12
│   ├── 03-practice/          13–20 (13b level picker), 37
│   ├── 04-exams/             21–27
│   ├── 05-missions/          28–32
│   ├── 06-profile/           33, 34, 36, 36b
│   ├── 07-admin/             A1–A7
│   ├── 08-certificate/       35 certificate, 35b share sheet, 35c shared, 35d Facebook paste
│   └── 09-verify-web/        W1 desktop, W2 phone, W3 not found, S1 link preview (1200×630)
└── .cache/                # 1× JPEG thumbnails embedded in draw.io (safe to delete)
```

## Rebuild

Requires macOS (uses `sips`), Python 3 and Google Chrome.

```bash
python3 design/src/build.py                      # everything (60 screens + draw.io, ~45 s)
python3 design/src/build.py 23-exam-question A2-items   # only these screens, then draw.io
python3 design/src/build.py --no-render          # draw.io from existing screenshots
```

## Animations

Every illustration is inline SVG animated with CSS keyframes from `app.css` (`.a-flicker`, `.a-draw`, `.a-pop`, `.a-shake`, `.a-ring`, `.a-fly`, `.a-shine`, `.a-needle`, `.a-fall`…).

- **See them move:** open `design/html/index.html` in a browser.
- **Rule:** an element's resting state is its final frame, so nothing is lost when motion is off.
- **Screenshots** load each page with `?still` (adds `html.still`) and `--force-prefers-reduced-motion`, so the PNGs show the resting frame. The app should do the same when the user turns on Reduce Motion.
- **Timing:** ≤ 1 s, used only to explain a state change (correct, wrong, sent, unlocked). Loops are limited to the flame and the bell.

## Bangla UI and voices

The mobile screens ship in Bangla. They are written in English and turned into Bangla at build time by `bn.localize()`:

- **UI labels** come from the `TR` dictionary and use simple spoken Bangla (`bn`) or English (`en`). Digits become Bangla digits in `bn`.
- **App messages** (correct/wrong, errors, welcome, streak…) come from `messages.json` in the voice that `SCREEN_VOICE` gives each screen. The draw.io note under each screen names that voice, e.g. "মেসেজ: চাটগাঁইয়া".
- **Never translated:** learning content (idioms, meanings, examples), names, emails, shown passwords and the certificate (`translate="no"`).
- **English on purpose:** the certificate, the share caption and the public verify pages (W1–W3, flag `en=True`) are English, because LinkedIn / Facebook readers are a mixed audience. The caption text lives in `packages/shared/copy/share.json`.
- **Untranslated text:** the build prints any English left on a mobile screen. Add new UI strings to `TR`.

The rules for the voices are in [docs/VOICE.md](../docs/VOICE.md).

## Tokens (short)

| Token | Value | Use |
|---|---|---|
| `--bg` / `--surface` | `#F2F2F7` / `#FFFFFF` | iOS grouped background / cards and lists |
| `--ink` / `--ink-2` / `--ink-3` | `#1C1C1E` / `#5E5E63` / `#8E8E93` | label / secondary / tertiary |
| `--brand` | `#0B8A6F` | app tint: primary action, progress |
| `--accent` | `#FF9500` | streak, XP, rewards only |
| `--en` / `--bn` / `--mix` | `#007AFF` / `#0B8A6F` / `#AF52DE` | language track colour everywhere |
| `--ok-fill` / `--bad` | `#34C759` / `#FF3B30` | answer feedback |
| `--c-mint` … `--c-teal` | pastels | card backgrounds: mint learned · peach streak · rose mistakes · sky idiom · lav mission · lemon hint |
| `--g-brand` … `--g-gray` | gradients | glyph tiles (`.sym`) and hero cards |
| Practice levels | `.lvl.easy` / `.medium` / `.hard` | green / orange / red: সহজ / মাঝারি / কঠিন |
| Fonts | SF Pro / Inter · Kohinoor Bangla | `.bn` is added automatically to Bengali text |

In the app, the same tokens go into `packages/shared/theme.ts` and are used by both Tailwind (web) and NativeWind (Expo).
