/** Design tokens ported 1:1 from design/src/app.css. */
export const C = {
  bg: "#F2F2F7",
  surface: "#FFFFFF",
  surface2: "#EEEEF0",
  line: "#E5E5EA",
  sep: "#D8D8DC",
  ink: "#1C1C1E",
  ink2: "#5E5E63",
  ink3: "#8E8E93",
  brand: "#0B8A6F",
  brand700: "#076650",
  brand50: "#E2F5EE",
  accent: "#FF9500",
  accent700: "#C25E00",
  accent50: "#FFF1DE",
  en: "#007AFF",
  en50: "#E3EFFF",
  bn: "#0B8A6F",
  bn50: "#E2F5EE",
  mix: "#AF52DE",
  mix50: "#F4E9FB",
  ok: "#24A148",
  okFill: "#34C759",
  ok50: "#E5F7EA",
  bad: "#FF3B30",
  badInk: "#C9261C",
  bad50: "#FFEBEA",
  // pastels
  mint: "#DFF6EC",
  sky: "#E2EFFF",
  lav: "#EFE7FD",
  peach: "#FFEBDC",
  rose: "#FFE5EA",
  lemon: "#FFF5CF",
  teal: "#DDF4F6",
  white: "#FFFFFF",
  li: "#0A66C2",
  fb: "#1877F2",
} as const;

export type GradientName = "brand" | "orange" | "blue" | "purple" | "pink" | "teal" | "indigo" | "red" | "gray" | "green" | "gold";
export const G: Record<GradientName, readonly [string, string, ...string[]]> = {
  brand: ["#19B38F", "#0B8A6F", "#086E66"],
  orange: ["#FFB340", "#FF8A00"],
  blue: ["#3D9BFF", "#0064E0"],
  purple: ["#C77DFF", "#8E3FD6"],
  pink: ["#FF6B8B", "#F0365B"],
  teal: ["#4FD1D9", "#1A9FB3"],
  indigo: ["#7D7AFF", "#4B47D6"],
  red: ["#FF6A5F", "#E5281D"],
  gray: ["#AEAEB2", "#8E8E93"],
  green: ["#5BE27F", "#34C759"],
  gold: ["#FFE066", "#FFAA00"],
};

export const R = { sm: 10, md: 14, lg: 22, hero: 26, card: 20, sheet: 38 } as const;

export const shadow = {
  card: { shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  float: { shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 24, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  soft: { shadowColor: "#000", shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
} as const;

export type TrackKey = "ENGLISH" | "BANGLA" | "MIXED";
export const TRACK_COLOR: Record<TrackKey, { fg: string; bg: string; grad: GradientName; pastel: string }> = {
  ENGLISH: { fg: C.en, bg: C.en50, grad: "blue", pastel: C.sky },
  BANGLA: { fg: C.bn, bg: C.bn50, grad: "brand", pastel: C.mint },
  MIXED: { fg: C.mix, bg: C.mix50, grad: "purple", pastel: C.lav },
};

export type LevelKey = "EASY" | "MEDIUM" | "HARD" | "AUTO";
export const LEVEL_COLOR: Record<LevelKey, { fg: string; bg: string; card: string; art: string }> = {
  EASY: { fg: "#0C7A5E", bg: "#DFF6EC", card: C.mint, art: "#C8F0DE" },
  MEDIUM: { fg: "#B35300", bg: "#FFEBDC", card: C.peach, art: "#FFDDBF" },
  HARD: { fg: "#C9261C", bg: "#FFE5EA", card: C.rose, art: "#FFD3D9" },
  AUTO: { fg: "#5856D6", bg: "#ECEBFF", card: C.lav, art: "#DFDCFF" },
};

export const HEAT = ["#E5E5EA", "#BDEBD9", "#6FD2AE", "#1FA884", "#087A60"] as const;

/** horizontal page gutter */
export const GUTTER = 16;

// ---- safe lookups: keys come from the API (enums can grow, admin data can be anything) -----------

/** gradient stops for a name; unknown names fall back to brand, so LinearGradient never gets undefined */
export const gradColors = (name: string | null | undefined): readonly [string, string, ...string[]] => G[name as GradientName] ?? G.brand;
export const isGradient = (name: unknown): name is GradientName => typeof name === "string" && name in G;
export const trackColorOf = (t: string | null | undefined) => TRACK_COLOR[t as TrackKey] ?? TRACK_COLOR.MIXED;
export const levelColorOf = (l: string | null | undefined) => LEVEL_COLOR[l as LevelKey] ?? LEVEL_COLOR.MEDIUM;
/** BEGINNER / INTERMEDIATE / ADVANCED (content difficulty) → EASY / MEDIUM / HARD (practice level), MEDIUM when unknown */
export const levelOfDifficulty = (d: string | null | undefined): LevelKey => (d === "BEGINNER" ? "EASY" : d === "ADVANCED" ? "HARD" : d === "EASY" || d === "HARD" ? d : "MEDIUM");
/** a / b as 0..1; 0 when b is 0, missing or not a number (no NaN / Infinity in bars and rings) */
export const ratio = (a: number | null | undefined, b: number | null | undefined) => {
  const r = Number(a) / Number(b);
  return Number.isFinite(r) ? Math.max(0, Math.min(1, r)) : 0;
};
/** whole percent 0..100 of a / b, NaN-safe */
export const pct = (a: number | null | undefined, b: number | null | undefined) => Math.round(ratio(a, b) * 100);
/** a finite number or the fallback */
export const num = (x: unknown, fallback = 0) => (typeof x === "number" && Number.isFinite(x) ? x : fallback);
