# Voice & tone — how the app talks

The app should sound like a friend from home, not a textbook. With the Bangla UI (`User.uiLang = BN`), every message — right or wrong answers, errors, account creation, streaks, missions, exams — can come in the learner's own way of speaking.

## 1. Two layers of text

| Layer | Examples | Language |
|---|---|---|
| **UI labels** | tab names, buttons, section titles, settings rows | Simple spoken shuddho (চলিত). Short words; English loanwords are fine where Bangladeshis use them naturally (প্র্যাকটিস, মিশন, স্ট্রিক, XP, লগ ইন). |
| **Messages** | “জব্বর অইয়ে!”, “নেট তো গেছে গা!”, “আরে Rahim, আসো আসো! 🎉” | The user's **voice**: shuddho, ঢাকাইয়া, চাটগাঁইয়া, সিলেটি — or a mix |

Messages live in one file: [`packages/shared/copy/messages.json`](../packages/shared/copy/messages.json). The app reads them with `say()` from [`packages/shared/src/copy.ts`](../packages/shared/src/copy.ts). The design mockups read the same file, so the screens always show real copy.

## 2. Voices (`User.voice`)

| Voice | Sounds like | Example (correct answer) |
|---|---|---|
| `MIXED` *(default)* | Mostly shuddho, with dialect lines dropped in now and then | any of the below |
| `SHUDDHO` | Standard চলিত | একদম ঠিক! |
| `DHAKAIYA` | Dhaka | জোস হইছে! |
| `CHATGAIYA` | Chittagong | জব্বর অইয়ে! |
| `SYLHETI` | Sylhet | বাক্কা বালা! |

- **Mixed weights:** shuddho 40%, Dhakaiya 25%, Chatgaiya 17.5%, Sylheti 17.5% (`mixWeights` in the JSON).
- **Stable pick:** the seed is `userId + day + message key`. Each message keeps the same line for the whole day and changes the next day, so screens don't flicker.
- **Changing it:** Settings → মেসেজের স্টাইল shows a sample line for each voice. Onboarding never asks, because MIXED is a good default.
- **English UI:** when `uiLang = EN`, the `en` text is always used.

## 3. The safety rule: critical messages

Some messages carry an instruction people must not misread — a wait time, how many tries are left, something that can't be undone, or what happens to exam answers. These are marked `"critical": true`:

- the **title** still uses the user's voice (keeps it warm: “ইমেইল-পাসওয়ার্ড ন মিলের দে!”);
- the **body** is **always shuddho** (keeps it clear: “দুটোই আরেকবার দেখে লেখো। আর ২ বার চেষ্টা করা যাবে।…”).

Critical: login failed, too many tries, email already used, weak password, reset link sent / expired, password changed, invalid email, Google failed, log out, delete account, grace day used, mission failed, exam submit, exam time up, exam failed, and every `error.*` message.

## 4. Writing rules

1. **Talk like a friend, use তুমি.** Chatgaiya uses তুঁই / তোঁয়ার as the তুমি-level form. Never use তুই and never use insults, even as jokes. Leave out gendered address like ভাই, আপা, মামা, because we don't know who is reading.
2. **Never blame the user.** Say “কোডটা মিলল না”, not “তুমি ভুল কোড দিয়েছো”. For server errors, say it's on our side.
3. **Wrong answer = encouragement + what's next.** Don't show a red cross on its own. Say the item will come back, then show the right answer.
4. **One idea per message.** The title is at most about 6 words; the body is one or two short sentences.
5. **Every error has a next step.** For example: try again, check Wi-Fi, wait N minutes, or continue with email.
6. **Numbers in Bangla digits** in the Bangla UI (১২ দিনের স্ট্রিক). Emails, codes, URLs and certificate IDs stay as they are.
7. **Learning content is never in dialect.** Idioms, বাগধারা, meanings and examples are always standard (shuddho / English). Dialect is only for the app's own voice.
8. **Emoji:** at most one per message, and only on happy moments (🎉 🔥 💪 🏆). Never on errors.
9. **Respect regions.** Dialect lines should feel warm and familiar, never like a caricature. If someone from that region would wince at a line, rewrite it.

## 5. Review before launch

The Chatgaiya and Sylheti lines were drafted without a native speaker and **must be checked by one** before launch. Spelling isn't standardised; follow common social-media usage in each region. Dhakaiya means everyday Dhaka speech (হইছে, করতাছো, কাইলকা), not heavy Puran Dhaka Kutti.

Suggested process:

1. Find one native reviewer per dialect.
2. Have them review every line in `messages.json`.
3. Run a small A/B test: `MIXED` vs `SHUDDHO` default. Compare D7 retention and the opt-out rate in Settings.

## 6. Adding a message

```jsonc
"mission.grace_used": {
  "critical": true,                          // body forced to shuddho
  "title": { "en": "...", "shuddho": "...", "dhakaiya": "...", "chatgaiya": "...", "sylheti": "..." },
  "body":  { "en": "Grace days left: {left}…", "shuddho": "আর {left}টা ছাড়ের দিন বাকি…" }
}
```

```ts
const m = say("mission.grace_used", { lang: user.uiLang, voice: user.voice, seed: `${user.id}:${today}`, vars: { left: 1 } });
toast(m.title, m.body);
```

- **Required fields:** `en` and `shuddho` for each part.
- **Optional:** the dialect lines; a missing one falls back to shuddho.
- **Variety:** a part may be a list (`["জোস হইছে!", "ঝাক্কাস!"]`).
- **CI check:** CI should verify that every key has `en` + `shuddho`, and that the `{vars}` match across variants.
