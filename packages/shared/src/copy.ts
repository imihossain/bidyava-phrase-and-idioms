/**
 * say() — the one function that turns a message key into user-facing text.
 *
 *   say("answer.correct", { lang: "BN", seed: `${userId}:${day}` })
 *   → { title: "দারুণ!", dialect: "bn" }
 *
 * Rules:
 *  - lang EN → `en` text, always.
 *  - lang BN → `bn` text, always.
 *  - numbers are shown in Bangla digits in BN (১২, ৮০%).
 */
import deck from "../copy/messages.json";

export type Voice = "EN" | "BN";
export type Dialect = "bn";
export type UiLang = "EN" | "BN";

type Line = string | string[];
type Variants = { en: Line; bn: Line };
type Message = { critical?: boolean; title: Variants; body?: Variants };

export type MessageKey = keyof typeof deck.messages;
export type Vars = Record<string, string | number>;

export interface SayOptions {
  lang: UiLang;
  voice?: Voice;
  /** Stable per user + day, e.g. `${userId}:${yyyy-mm-dd}`. Same seed → same line. */
  seed?: string;
  vars?: Vars;
}

export interface Said {
  title: string;
  body?: string;
  dialect: Dialect | "en";
}

const MESSAGES = deck.messages as unknown as Record<MessageKey, Message>;

/** FNV-1a, 32-bit. Small, fast, same result on server, web and React Native. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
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

  return {
    title: fill(pickLine(msg.title.bn, seed), vars, true),
    body: msg.body && fill(pickLine(msg.body.bn, seed), vars, true),
    dialect: "bn",
  };
}

/** Every key, for the copy-deck test (each key must have en + bn for title, and body if any). */
export const messageKeys = Object.keys(MESSAGES) as MessageKey[];

/** Sample line for `bn` — used by previews. */
export function preview(key: MessageKey, vars: Vars = {}): Record<Dialect, string> {
  return {
    bn: fill(pickLine(MESSAGES[key].title.bn, "preview"), vars, true),
  };
}
