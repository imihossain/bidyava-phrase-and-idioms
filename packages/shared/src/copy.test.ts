import { describe, expect, it } from "vitest";
import deck from "../copy/messages.json";
import { messageKeys, preview, say, toBnDigits, type Dialect, type MessageKey, type Voice } from "./copy";

const messages = deck.messages as Record<string, { critical?: boolean; title: Record<string, unknown>; body?: Record<string, unknown> }>;
const VOICES: Voice[] = ["MIXED", "SHUDDHO", "DHAKAIYA", "CHATGAIYA", "SYLHETI"];
const criticalKeys = messageKeys.filter((k) => messages[k].critical);

describe("copy deck", () => {
  it("every message has en + shuddho for title (and body when present)", () => {
    expect(messageKeys.length).toBeGreaterThanOrEqual(50);
    for (const k of messageKeys) {
      const m = messages[k];
      expect(m.title.en, k).toBeTruthy();
      expect(m.title.shuddho, k).toBeTruthy();
      if (m.body) {
        expect(m.body.en, k).toBeTruthy();
        expect(m.body.shuddho, k).toBeTruthy();
      }
    }
  });

  it("the server's messageKeys exist", () => {
    for (const k of ["auth.login_failed", "auth.too_many_tries", "auth.email_taken", "auth.password_weak", "auth.email_invalid", "exam.expired", "certificate.not_found", "error.generic", "error.session_expired", "error.not_found", "error.rate_limited"]) {
      expect(messageKeys).toContain(k);
    }
  });

  it("unknown key throws", () => {
    expect(() => say("nope.nope" as MessageKey, { lang: "BN", voice: "SHUDDHO" })).toThrow(/unknown message key/);
  });
});

describe("say()", () => {
  it("EN always returns the English line", () => {
    for (const voice of VOICES) {
      const r = say("auth.login_failed", { lang: "EN", voice, vars: { left: 3 } });
      expect(r.dialect).toBe("en");
      expect(r.title).toBe("Email or password didn’t match");
      expect(r.body).toContain("3 tries left");
    }
  });

  it("BN with a fixed voice uses that dialect for the title", () => {
    const fixed: [Voice, Dialect][] = [["SHUDDHO", "shuddho"], ["DHAKAIYA", "dhakaiya"], ["CHATGAIYA", "chatgaiya"], ["SYLHETI", "sylheti"]];
    for (const [voice, dialect] of fixed) {
      const r = say("auth.too_many_tries", { lang: "BN", voice, vars: { min: 15 } });
      expect(r.dialect).toBe(dialect);
      expect(r.title).toBe(messages["auth.too_many_tries"].title[dialect]);
    }
  });

  it("critical bodies are always shuddho, whatever the voice", () => {
    expect(criticalKeys.length).toBeGreaterThan(10);
    for (const k of criticalKeys) {
      if (!messages[k].body) continue;
      const vars = { left: 3, min: 15, email: "a@b.co", answered: 4, total: 10, score: 40, pass: 60, n: 2, days: 1 };
      const shuddho = say(k, { lang: "BN", voice: "SHUDDHO", vars }).body;
      for (const voice of VOICES) {
        for (const seed of ["u1:2026-01-01", "u2:2026-01-02", "u3:2026-01-03"]) {
          expect(say(k, { lang: "BN", voice, seed, vars }).body, `${k} ${voice}`).toBe(shuddho);
        }
      }
    }
  });

  it("non-critical bodies follow the voice", () => {
    const k = messageKeys.find((x) => !messages[x].critical && messages[x].body && (messages[x].body as Record<string, unknown>).dhakaiya);
    if (!k) return;
    const r = say(k, { lang: "BN", voice: "DHAKAIYA", vars: { n: 1, streak: 2, days: 3, day: 4, mission: "M", score: 5, xp: 6 } });
    expect(r.dialect).toBe("dhakaiya");
    expect(r.body).not.toBe(say(k, { lang: "BN", voice: "SHUDDHO", vars: { n: 1, streak: 2, days: 3, day: 4, mission: "M", score: 5, xp: 6 } }).body);
  });

  it("Bangla digits: numbers in vars and in templates", () => {
    const r = say("home.goal_left", { lang: "BN", voice: "SHUDDHO", vars: { n: 3, streak: 12 } });
    expect(r.title).toBe("আর ৩টা করলেই ১২ দিনের স্ট্রিক টিকে থাকবে");
    expect(r.title).not.toMatch(/[0-9]/);
    const big = say("exam.passed", { lang: "BN", voice: "SHUDDHO", vars: { score: 1234 } });
    expect(big.title).toContain("১,২৩৪");
    expect(say("exam.passed", { lang: "EN", voice: "SHUDDHO", vars: { score: 1234 } }).title).toContain("1,234");
    // string vars are not converted
    expect(say("auth.reset_sent", { lang: "BN", voice: "SHUDDHO", vars: { email: "user2@x.com" } }).body).toContain("user2@x.com");
    expect(toBnDigits("PI 2026")).toBe("PI ২০২৬");
  });

  it("a missing dialect falls back to shuddho", () => {
    const k = "certificate.not_found";
    expect(messages[k].title.sylheti).toBeUndefined();
    const r = say(k, { lang: "BN", voice: "SYLHETI" });
    expect(r.dialect).toBe("sylheti");
    expect(r.title).toBe(messages[k].title.shuddho);
  });

  it("MIXED: same seed → same dialect and line; different seeds spread across dialects", () => {
    const a = say("answer.correct", { lang: "BN", voice: "MIXED", seed: "user-1:2026-12-04" });
    for (let i = 0; i < 5; i++) expect(say("answer.correct", { lang: "BN", voice: "MIXED", seed: "user-1:2026-12-04" })).toEqual(a);
    const counts: Record<string, number> = {};
    for (let i = 0; i < 4000; i++) {
      const d = say("answer.correct", { lang: "BN", voice: "MIXED", seed: `user-${i}:2026-12-04` }).dialect;
      counts[d] = (counts[d] ?? 0) + 1;
    }
    expect(Object.keys(counts).sort()).toEqual(["chatgaiya", "dhakaiya", "shuddho", "sylheti"]);
    // weights 40 / 25 / 17.5 / 17.5
    expect(counts.shuddho / 4000).toBeGreaterThan(0.33);
    expect(counts.shuddho / 4000).toBeLessThan(0.47);
    expect(counts.dhakaiya / 4000).toBeGreaterThan(0.19);
    expect(counts.dhakaiya / 4000).toBeLessThan(0.31);
  });

  it("MIXED picks the title from the chosen dialect's list", () => {
    for (let i = 0; i < 50; i++) {
      const r = say("answer.correct", { lang: "BN", voice: "MIXED", seed: `s${i}` });
      expect(messages["answer.correct"].title[r.dialect] as string[]).toContain(r.title);
    }
  });

  it("preview gives one line per dialect", () => {
    const p = preview("streak.kept", { n: 7 });
    expect(Object.keys(p).sort()).toEqual(["chatgaiya", "dhakaiya", "shuddho", "sylheti"]);
    expect(p.shuddho).toContain("৭");
  });
});
