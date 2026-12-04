/** Track ↔ languages ↔ share.ts short track. */
export type Track = "ENGLISH" | "BANGLA" | "MIXED";
export type Lang = "EN" | "BN";
export type ShareTrack = "EN" | "BN" | "MIX";

export function trackLangs(track: Track): Lang[] {
  return track === "ENGLISH" ? ["EN"] : track === "BANGLA" ? ["BN"] : ["EN", "BN"];
}

const TO_SHARE: Record<Track, ShareTrack> = { ENGLISH: "EN", BANGLA: "BN", MIXED: "MIX" };
const FROM_SHARE: Record<ShareTrack, Track> = { EN: "ENGLISH", BN: "BANGLA", MIX: "MIXED" };

/** Prisma Track → share.ts `EN | BN | MIX` */
export const toShareTrack = (t: Track): ShareTrack => TO_SHARE[t];
/** share.ts `EN | BN | MIX` → Prisma Track */
export const fromShareTrack = (t: ShareTrack): Track => FROM_SHARE[t];

export const trackLabelEn: Record<Track, string> = { ENGLISH: "English", BANGLA: "Bangla", MIXED: "Mixed" };
