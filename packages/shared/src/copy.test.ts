import { describe, expect, it } from "vitest";
import deck from "../copy/messages.json";
import { messageKeys, preview, say, toBnDigits, type MessageKey } from "./copy";

const messages = deck.messages as Record<string, { critical?: boolean; title: Record<string, unknown>; body?: Record<string, unknown> }>;

describe("copy deck", () => {
  it("every message has en + bn for title (and body when present)", () => {
    expect(messageKeys.length).toBeGreaterThanOrEqual(50);
    for (const k of messageKeys) {
      const m = messages[k];
      expect(m.title.en, k).toBeTruthy();
      expect(m.title.bn, k).toBeTruthy();
      if (m.body) {
        expect(m.body.en, k).toBeTruthy();
        expect(m.body.bn, k).toBeTruthy();
      }
    }
  });

  it("the server's messageKeys exist", () => {
    for (const k of ["auth.login_failed", "auth.too_many_tries", "auth.email_taken", "auth.password_weak", "auth.email_invalid", "exam.expired", "certificate.not_found", "error.generic", "error.session_expired", "error.not_found", "error.rate_limited"]) {
      expect(messageKeys).toContain(k);
    }
  });

  it("unknown key throws", () => {
    expect(() => say("nope.nope" as MessageKey, { lang: "BN" })).toThrow(/unknown message key/);
  });
});

describe("say()", () => {
  it("EN always returns the English line", () => {
    const r = say("auth.login_failed", { lang: "EN", vars: { left: 3 } });
    expect(r.dialect).toBe("en");
    expect(r.title).toBe("Email or password didn’t match");
    expect(r.body).toContain("3 tries left");
  });

  it("BN always returns the Bangla line", () => {
    const r = say("auth.too_many_tries", { lang: "BN", vars: { min: 15 } });
    expect(r.dialect).toBe("bn");
    expect(r.title).toBe(messages["auth.too_many_tries"].title.bn);
  });

  it("Bangla digits: numbers in vars and in templates", () => {
    const r = say("home.goal_left", { lang: "BN", vars: { n: 3, streak: 12 } });
    expect(r.title).toBe("আর ৩টা করলেই ১২ দিনের স্ট্রিক টিকে থাকবে");
    expect(r.title).not.toMatch(/[0-9]/);
    const big = say("exam.passed", { lang: "BN", vars: { score: 1234 } });
    expect(big.title).toContain("১,২৩৪");
    expect(say("exam.passed", { lang: "EN", vars: { score: 1234 } }).title).toContain("1,234");
    expect(say("auth.reset_sent", { lang: "BN", vars: { email: "user2@x.com" } }).body).toContain("user2@x.com");
    expect(toBnDigits("PI 2026")).toBe("PI ২০২৬");
  });

  it("preview gives the bn line", () => {
    const p = preview("streak.kept", { n: 7 });
    expect(Object.keys(p)).toEqual(["bn"]);
    expect(p.bn).toContain("৭");
  });
});
