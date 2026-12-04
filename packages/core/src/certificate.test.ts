import { describe, expect, it } from "vitest";
import { CERT_ALPHABET, CERT_CODE_RE, certificateShareInput, generateCertificateCode, isCertificateCode, normalizeCertificateCode, publicName } from "./certificate";
import { seededRng } from "./random";
import { fromShareTrack, toShareTrack, trackLangs } from "./track";

describe("certificate codes", () => {
  it("alphabet is Crockford-style without 0/O/1/I/L/U", () => {
    expect(CERT_ALPHABET).toHaveLength(30);
    for (const ch of "0O1ILU") expect(CERT_ALPHABET).not.toContain(ch);
    expect(new Set(CERT_ALPHABET).size).toBe(CERT_ALPHABET.length);
  });

  it("format PI-XXXX-XX and no ambiguous characters (crypto rng)", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 2000; i++) {
      const c = generateCertificateCode();
      expect(c).toMatch(CERT_CODE_RE);
      expect(c.slice(3)).not.toMatch(/[01OILU]/);
      seen.add(c);
    }
    expect(seen.size).toBeGreaterThan(1990);
  });

  it("deterministic with an injected rng; edges of the alphabet", () => {
    expect(generateCertificateCode(() => 0)).toBe("PI-2222-22");
    expect(generateCertificateCode(() => 0.99999)).toBe("PI-ZZZZ-ZZ");
    expect(generateCertificateCode(seededRng(1))).toBe(generateCertificateCode(seededRng(1)));
  });

  it("validation + normalisation", () => {
    expect(isCertificateCode("PI-7K2X-9A")).toBe(true);
    expect(isCertificateCode("PI-7K2X-91")).toBe(false); // 1 is not in the alphabet
    expect(isCertificateCode("pi-7k2x-9a")).toBe(false);
    expect(normalizeCertificateCode(" pi-7k2x-9a ")).toBe("PI-7K2X-9A");
    expect(normalizeCertificateCode("7K2X9A")).toBe("PI-7K2X-9A");
    expect(normalizeCertificateCode("PI 7K2X 9A")).toBe("PI-7K2X-9A");
    expect(normalizeCertificateCode("PI-0OIL-AB")).toBeNull();
    expect(normalizeCertificateCode("PI-7K2X")).toBeNull();
  });

  it("publicName + share input", () => {
    expect(publicName("Rahim Uddin")).toBe("Rahim U.");
    expect(publicName("  Nusrat  Jahan  Ria ")).toBe("Nusrat R.");
    expect(publicName("Mitu")).toBe("Mitu");
    expect(publicName("")).toBe("Learner");
    expect(publicName(null)).toBe("Learner");
    const at = new Date("2026-02-03T00:00:00Z");
    expect(
      certificateShareInput({
        code: "PI-7K2X-9A",
        holderName: "Rahim Uddin",
        missionTitle: "7-Day English Starter",
        track: "MIXED",
        stats: { items: 28, accuracy: 91, daysDone: 7, daysTotal: 7, finalScore: 18, finalTotal: 20 },
        issuedAt: at,
      }),
    ).toEqual({ code: "PI-7K2X-9A", name: "Rahim Uddin", mission: "7-Day English Starter", track: "MIX", days: 7, items: 28, accuracy: 91, issuedAt: at });
  });
});

describe("track mapping (core)", () => {
  it("languages and share tracks", () => {
    expect(trackLangs("ENGLISH")).toEqual(["EN"]);
    expect(trackLangs("BANGLA")).toEqual(["BN"]);
    expect(trackLangs("MIXED")).toEqual(["EN", "BN"]);
    for (const t of ["ENGLISH", "BANGLA", "MIXED"] as const) expect(fromShareTrack(toShareTrack(t))).toBe(t);
    expect(toShareTrack("MIXED")).toBe("MIX");
  });
});
