/**
 * say() — the one function that turns a message key into user-facing text.
 *
 *   say("answer.correct", { lang: "BN", voice: "MIXED", seed: `${userId}:${day}` })
 *   → { title: "জব্বর অইয়ে!", dialect: "chatgaiya" }
 *
 * Rules (docs/VOICE.md):
 *  - lang EN → `en` text, always.
 *  - lang BN → the user's voice. MIXED picks a dialect per message using mixWeights,
 *    seeded so the same user sees the same line all day (no flicker on re-render).
 *  - critical messages: the title follows the voice, the body is ALWAYS shuddho, so
 *    instructions ("wait 5 minutes", "this can't be undone") are clear to everyone.
 *  - a missing dialect falls back to shuddho.
 *  - numbers are shown in Bangla digits in BN (১২, ৮০%).
 */
import deck from "../copy/messages.json";

export type Voice = "MIXED" | "SHUDDHO" | "DHAKAIYA" | "CHATGAIYA" | "SYLHETI";
export type Dialect = "shuddho" | "dhakaiya" | "chatgaiya" | "sylheti";
export type UiLang = "EN" | "BN";

type Line = string | string[];
type Variants = { en: Line; shuddho: Line } & Partial<Record<Exclude<Dialect, "shuddho">, Line>>;
type Message = { critical?: boolean; title: Variants; body?: Variants };

export type MessageKey = keyof typeof deck.messages;
export type Vars = Record<string, string | number>;

export interface SayOptions {
  lang: UiLang;
  voice: Voice;
  /** Stable per user + day, e.g. `${userId}:${yyyy-mm-dd}`. Same seed → same line. */
  seed?: string;
  vars?: Vars;
}

export interface Said {
  title: string;
  body?: string;
  /** What was actually used — handy for analytics ("do Sylheti lines get more retries?"). */
  dialect: Dialect | "en";
}

const MESSAGES = deck.messages as unknown as Record<MessageKey, Message>;
const WEIGHTS = deck.mixWeights as Record<Dialect, number>;
const DIALECTS = deck.voices as Dialect[];

/** FNV-1a, 32-bit. Small, fast, same result on server, web and React Native. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function pickDialect(voice: Voice, seed: string): Dialect {
  if (voice !== "MIXED") return voice.toLowerCase() as Dialect;
  const total = DIALECTS.reduce((s, d) => s + WEIGHTS[d], 0);
  let r = (hash(seed) % 10_000) / 10_000 * total;
  for (const d of DIALECTS) {
    r -= WEIGHTS[d];
    if (r < 0) return d;
  }
  return "shuddho";
}

function pickLine(line: Line, seed: string): string {
  if (typeof line === "string") return line;
  return line[hash(seed + "#line") % line.length];
}

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
export const toBnDigits = (s: string) => s.replace(/[0-9]/g, (d) => BN_DIGITS[+d]);

function fill(template: string, vars: Vars, bn: boolean): string {
  // Digits written in the template are converted; string vars (emails, names) are not.
  const text = bn ? toBnDigits(template) : template;
  return text.replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = vars[k];
    if (v === undefined) return `{${k}}`;
    if (typeof v === "number") return bn ? new Intl.NumberFormat("bn-BD").format(v) : v.toLocaleString("en-US");
    return v;
  });
}

function resolve(v: Variants, dialect: Dialect | "en"): Line {
  return (v as Record<string, Line | undefined>)[dialect] ?? v.shuddho;
}

export function say(key: MessageKey, opts: SayOptions): Said {
  const msg = MESSAGES[key];
  if (!msg) throw new Error(`copy: unknown message key "${key}"`);
  const vars = opts.vars ?? {};
  const seed = `${opts.seed ?? ""}:${key}`;

  if (opts.lang === "EN") {
    return {
      title: fill(pickLine(msg.title.en, seed), vars, false),
      body: msg.body && fill(pickLine(msg.body.en, seed), vars, false),
      dialect: "en",
    };
  }

  const dialect = pickDialect(opts.voice, seed);
  const bodyDialect: Dialect = msg.critical ? "shuddho" : dialect;
  return {
    title: fill(pickLine(resolve(msg.title, dialect), seed), vars, true),
    body: msg.body && fill(pickLine(resolve(msg.body, bodyDialect), seed), vars, true),
    dialect,
  };
}

/** Every key, for the copy-deck test (each key must have en + shuddho for title, and body if any). */
export const messageKeys = Object.keys(MESSAGES) as MessageKey[];

/** Sample line per dialect — used by Settings → "মেসেজের স্টাইল" to preview each voice. */
export function preview(key: MessageKey, vars: Vars = {}): Record<Dialect, string> {
  return Object.fromEntries(
    DIALECTS.map((d) => [d, fill(pickLine(resolve(MESSAGES[key].title, d), "preview"), vars, true)]),
  ) as Record<Dialect, string>;
}
