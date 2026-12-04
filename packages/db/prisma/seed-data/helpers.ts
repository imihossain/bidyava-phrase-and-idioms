/** Small builders for seed content. Every example sentence contains the item text (or a ≥ 2-word tail of it) verbatim, so FILL_BLANK can be generated. */
import type { SDiff, SeedItem, SType } from "../seed-data";

export type Ex = [sentence: string, translation: string];
export const B: SDiff = "BEGINNER";
export const I: SDiff = "INTERMEDIATE";
export const A: SDiff = "ADVANCED";

const list = (ex: Ex | Ex[]): Ex[] => (typeof ex[0] === "string" ? [ex as Ex] : (ex as Ex[]));

/** English idiom / phrase / proverb */
export const e = (
  slug: string,
  type: SType,
  text: string,
  meaningEn: string,
  meaningBn: string,
  difficulty: SDiff,
  category: string,
  examples: Ex | Ex[],
  extra: Partial<SeedItem> = {},
): SeedItem => ({ slug, lang: "EN", type, text, meaningEn, meaningBn, difficulty, category, examples: list(examples), ...extra });

/** Bangla বাগধারা / প্রবাদ (meaningBn first, like the original seed helper) */
export const b = (
  slug: string,
  type: SType,
  text: string,
  meaningBn: string,
  meaningEn: string,
  difficulty: SDiff,
  category: string,
  examples: Ex | Ex[],
  extra: Partial<SeedItem> = {},
): SeedItem => ({ slug, lang: "BN", type, text, meaningEn, meaningBn, difficulty, category, examples: list(examples), ...extra });
