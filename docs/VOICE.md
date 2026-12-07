# Voice & Copy Guide

All user-facing copy lives in [packages/shared/copy/messages.json](../packages/shared/copy/messages.json) and is resolved by `say()` in [packages/shared/src/copy.ts](../packages/shared/src/copy.ts).

## Languages

Every message has two variants:

- **`en`**: English copy.
- **`bn`**: Standard Bangla (চলিত বাংলা) copy with Bangla digits (`০১২৩৪৫৬৭৮৯`).

`User.voice` and `User.uiLang` both use `EN` | `BN` (defaulting to `BN`).

## JSON Structure

```json
"mission.grace_used": {
  "critical": true,
  "title": { "en": "...", "bn": "..." },
  "body":  { "en": "Grace days left: {left}…", "bn": "আর {left}টা ছাড়ের দিন বাকি…" }
}
```

- **Required fields:** `en` and `bn` for `title` (and `body` when present).
- **CI check:** Unit tests verify that every key has `en` + `bn`.
