/**
 * Font files (subpath imports so only these weights are bundled) and the font picker.
 *
 * Bangla uses Noto Sans Bengali: clear digits (০-৯, tabular by design) and well-formed conjuncts.
 * Android ignores `fontWeight` for custom fonts, so every weight is its own family name and
 * fontFor() returns the right one; never set fontWeight together with these families.
 */
import { GreatVibes_400Regular } from "@expo-google-fonts/great-vibes/400Regular";
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { NotoSansBengali_400Regular } from "@expo-google-fonts/noto-sans-bengali/400Regular";
import { NotoSansBengali_500Medium } from "@expo-google-fonts/noto-sans-bengali/500Medium";
import { NotoSansBengali_600SemiBold } from "@expo-google-fonts/noto-sans-bengali/600SemiBold";
import { NotoSansBengali_700Bold } from "@expo-google-fonts/noto-sans-bengali/700Bold";
import { PlayfairDisplay_600SemiBold } from "@expo-google-fonts/playfair-display/600SemiBold";
import { PlayfairDisplay_700Bold } from "@expo-google-fonts/playfair-display/700Bold";

export const FONT_FILES = {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  NotoSansBengali_400Regular,
  NotoSansBengali_500Medium,
  NotoSansBengali_600SemiBold,
  NotoSansBengali_700Bold,
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
  GreatVibes_400Regular,
};

export type Weight = "400" | "500" | "600" | "700";
const W: Record<Weight, string> = { "400": "400Regular", "500": "500Medium", "600": "600SemiBold", "700": "700Bold" };

/** Any character of the Bengali block, digits ০-৯ and ৳ included. */
export const BN_RE = /[ঀ-৿]/;

/** true when the text (or any string in an array of them) contains a Bangla character */
export function isBn(text: unknown): boolean {
  if (typeof text === "string") return BN_RE.test(text);
  if (Array.isArray(text)) return text.some((t) => typeof t === "string" && BN_RE.test(t));
  return false;
}

export const BN_FAMILY = "NotoSansBengali_";

/**
 * Noto Sans Bengali for any text containing Bangla (a mixed string like "৭/১০" or "১২% XP" uses it as
 * a whole, so digits never fall back to a mismatched glyph), Inter otherwise.
 */
export function fontFor(text: unknown, weight: Weight = "400"): string {
  return (isBn(text) ? BN_FAMILY : "Inter_") + (W[weight] ?? W["400"]);
}

/** Bangla vowel signs (ি ী ু ূ ৃ) reach well above and below the line: never less than 1.5× for Bangla. */
export const BN_LINE = 1.5;
export const lineHeightFor = (size: number, ratio: number, bn: boolean) => Math.round(size * (bn ? Math.max(ratio, BN_LINE) : ratio));

export const SERIF = "PlayfairDisplay_700Bold";
export const SERIF_SEMI = "PlayfairDisplay_600SemiBold";
export const SCRIPT = "GreatVibes_400Regular";
