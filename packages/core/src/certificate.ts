/**
 * Certificate code `PI-XXXX-XX` — Crockford base32 without 0/O/1/I/L (and no U), random, 6 symbols.
 * The DB column is @unique; callers retry on collision.
 */
import type { CertificateShareInput } from "@phrase/shared/share";
import { toShareTrack, type Track } from "./track";

export const CERT_ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
export const CERT_CODE_RE = /^PI-[23456789ABCDEFGHJKMNPQRSTVWXYZ]{4}-[23456789ABCDEFGHJKMNPQRSTVWXYZ]{2}$/;

function cryptoRandom(): number {
  const c = (globalThis as { crypto?: { getRandomValues?: (a: Uint32Array) => Uint32Array } }).crypto;
  if (c?.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0] / 4294967296;
  return Math.random();
}

export function generateCertificateCode(rng: () => number = cryptoRandom): string {
  const pick = () => CERT_ALPHABET[Math.floor(rng() * CERT_ALPHABET.length) % CERT_ALPHABET.length];
  const s = Array.from({ length: 6 }, pick).join("");
  return `PI-${s.slice(0, 4)}-${s.slice(4)}`;
}

export function isCertificateCode(s: string): boolean {
  return CERT_CODE_RE.test(s);
}

/** Accept "pi7k2x91", " PI-7K2X-91 " … → "PI-7K2X-91" (or null if it cannot be a code). */
export function normalizeCertificateCode(input: string): string | null {
  const raw = input.toUpperCase().replace(/[^0-9A-Z]/g, "");
  const body = raw.startsWith("PI") ? raw.slice(2) : raw;
  if (body.length !== 6) return null;
  const code = `PI-${body.slice(0, 4)}-${body.slice(4)}`;
  return isCertificateCode(code) ? code : null;
}

export interface CertificateStats {
  items: number;
  accuracy: number;
  daysDone: number;
  daysTotal: number;
  finalScore: number | null;
  finalTotal: number | null;
  difficulty?: string;
}

/** Build the share.ts input from a stored certificate (snapshot fields only). */
export function certificateShareInput(c: {
  code: string;
  holderName: string;
  missionTitle: string;
  track: Track;
  stats: CertificateStats;
  issuedAt: Date;
}): CertificateShareInput {
  return {
    code: c.code,
    name: c.holderName,
    mission: c.missionTitle,
    track: toShareTrack(c.track),
    days: c.stats.daysTotal,
    items: c.stats.items,
    accuracy: c.stats.accuracy,
    issuedAt: c.issuedAt,
  };
}

/** "Rahim Uddin" → "Rahim U." (leaderboards) */
export function publicName(name: string | null | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Learner";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}
